import { useGSAP } from "@gsap/react";
import { useGLTF } from "@react-three/drei";
import { Canvas, useFrame } from "@react-three/fiber";
import { useMemo, useEffect, useRef, Suspense } from "react";
import gsap from "gsap";
import ScrollTrigger from "gsap/ScrollTrigger";
import * as THREE from "three";

gsap.registerPlugin(ScrollTrigger, useGSAP);

// 1. Definisikan daftar kemunculan kucing secara berurutan
// Sesuai request: Kucing 1, Kucing 2, Kucing 3, Kucing 1 lagi
// Fungsi untuk membuat daftar kucing acak secara otomatis
function generateRandomCats(totalCats) {
  const modelPaths = [
    "/Models/cat_01.glb",
    "/Models/cat_02.glb",
    "/Models/cat_03.glb",
  ];
  const catList = [];
  const tinggiKucing = -0.5; // Sesuaikan dengan tinggi idealmu

  for (let i = 0; i < totalCats; i++) {
    const randomPath =
      modelPaths[Math.floor(Math.random() * modelPaths.length)];

    // Kunci posisi 4 kucing pertama di tengah depan
    if (i === 0) {
      catList.push({
        path: randomPath,
        position: new THREE.Vector3(0, tinggiKucing, 0),
      });
      continue;
    }
    if (i === 1) {
      catList.push({
        path: randomPath,
        position: new THREE.Vector3(-0.5, tinggiKucing, -0.2),
      });
      continue;
    }
    if (i === 2) {
      catList.push({
        path: randomPath,
        position: new THREE.Vector3(0.5, tinggiKucing, -0.2),
      });
      continue;
    }
    if (i === 3) {
      catList.push({
        path: randomPath,
        position: new THREE.Vector3(0, tinggiKucing, 0.4),
      });
      continue;
    }

    // Untuk kucing ke-5 s/d 500, sebaran aslinya kita buat normal/agak rapat dulu
    const angle = Math.random() * Math.PI * 2;

    const radius = 1.2 + Math.random() * 6.5;

    // Konversi dari rumus lingkaran menjadi koordinat 3D X dan Z
    const x = Math.cos(angle) * radius;
    const z = Math.sin(angle) * radius; // Menyebar melingkar ke segala arah (depan, belakang, samping)

    // Sedikit variasi tinggi tanah agar alami
    const y = tinggiKucing + (Math.random() - 0.5) * 0.15;

    catList.push({
      path: randomPath,
      position: new THREE.Vector3(x, y, z),
    });
  }

  return catList;
}
// Cukup panggil fungsinya sekali, misal kamu mau total maksimal ada 50 kucing di project ini
const TOTAL_MAKSIMAL_KUCING = 500;
const CAT_LIST = generateRandomCats(TOTAL_MAKSIMAL_KUCING);
function SceneContent({ containerRef }) {
  const cat1 = useGLTF("/Models/cat_01.glb");
  const cat2 = useGLTF("/Models/cat_02.glb");
  const cat3 = useGLTF("/Models/cat_03.glb");
  const masterGroupRef = useRef();

  const spreadProgress = useRef({ value: 2.0 }); // Default awal: berjarak/renggang
  // 2. Buat array refs dinamis untuk 500 kucing
  const groupRefs = useRef([]);

  // 3. Gabungkan data posisi acak dengan klon modelnya masing-masing
  const catsToRender = useMemo(() => {
    return CAT_LIST.map((cat, index) => {
      // Untuk 4 kucing pertama, ikuti request awalmu (cat1, cat2, cat3, cat1)
      let targetScene;
      if (index === 0 || index === 3) targetScene = cat1.scene;
      else if (index === 1) targetScene = cat2.scene;
      else if (index === 2) targetScene = cat3.scene;
      else {
        // Sisanya (kucing ke 5 sampai 500) diacak modelnya
        const models = [cat1.scene, cat2.scene, cat3.scene];
        targetScene = models[index % models.length];
      }

      return {
        scene: targetScene.clone(), // Di-clone agar tidak konflik koordinat di Three.js
        position: cat.position,
      };
    });
  }, [cat1, cat2, cat3]);

  const scrollProgress = useRef({ value: 0 });

  useFrame((state) => {
    const aspect = state.size.width / state.size.height;
    const isMobile = aspect < 1.0;

    if (isMobile) {
      // Tampilan HP: Kamera mundur ke atas, FOV diperlebar (Efek lensa wide)
      state.camera.position.set(0, 3.5, 4.0);
      state.camera.fov = 70;
    } else {
      // Tampilan Desktop: Normal dan fokus
      state.camera.position.set(0, 2.0, 3.0);
      state.camera.fov = 50;
    }

    // Kamera tetap fokus mengunci pandangan ke area Kucing 1 di tengah
    state.camera.lookAt(0, -0.5, -0.5);
    state.camera.updateProjectionMatrix();
    const speedFactor = scrollProgress.current.value * 35;

    groupRefs.current.forEach((ref, index) => {
      if (ref && ref.scale.x > 0) {
        // Hanya animasikan kucing yang sudah muncul (scale > 0)

        // Memberikan variasi waktu agar lompatan antar kucing bergantian (tidak kompak barengan)
        const offset = index * 0.8;
        const time = speedFactor + offset;

        // 1. GERAKAN MELOMPAT (Naik Turun di Sumbu Y)
        // Menggunakan Math.abs agar nilainya selalu positif (membal ke atas permukaan tanah)
        const lompat = Math.abs(Math.sin(time)) * 0.25; // 0.25 adalah tinggi maksimal lompatannya

        // Ambil tinggi dasar asli kucing dari data awal (TOTAL_MAKSIMAL_KUCING list)
        const tinggiDasar = CAT_LIST[index].position.y;
        ref.position.y = tinggiDasar + lompat;

        // 2. GERAKAN BERGOYANG/MEMBAL (Miring Kiri Kanan di Sumbu Z)
        // Saat melompat, badannya ikut miring sedikit ke kiri dan kanan
        ref.rotation.z = Math.sin(time) * 0.15; // 0.15 radian membuat kemiringannya pas (tidak jungkir balik)

        // Sedikit efek menoleh halus mengikuti goyangan agar makin hidup
        ref.rotation.y = Math.cos(time) * 0.1;
      }
    });
  });
  useGSAP(
    () => {
      const isMobile = window.innerWidth < 768;

      // 1. Set posisi awal layout (Tetap sama)
      if (masterGroupRef.current) {
        if (isMobile) {
          masterGroupRef.current.position.set(0, -0.8, -0.5);
        } else {
          masterGroupRef.current.position.set(0, -0.2, 0);
        }
        // Pastikan rotasi awal ada di angka 0 (menghadap depan)
        masterGroupRef.current.rotation.set(0, 0, 0);
      }
      gsap
        .timeline({
          scrollTrigger: {
            trigger: containerRef.current,
            start: "top top",
            end: "bottom bottom",
            scrub: 1.5, // Efek smooth menoleh pelan saat scroll berhenti
          },
        })
        .to(masterGroupRef.current.rotation, { y: 0.3, ease: "none" }) // Scroll awal: Menoleh ke Kanan kamera (kucing nengok kiri mereka)
        .to(masterGroupRef.current.rotation, { y: -0.3, ease: "none" }) // Scroll tengah: Menoleh ke Kiri kamera
        .to(masterGroupRef.current.rotation, { y: 0, ease: "none" });
      // Jalur Kamera
      gsap.to(scrollProgress.current, {
        value: 1,
        scrollTrigger: {
          trigger: containerRef.current,
          start: "top top",
          end: "bottom bottom",
          scrub: 1.5,
          onUpdate: (self) => {
            const p = self.progress;
            if (p < 0.2) animateCatAccumulation(1);
            else if (p >= 0.2 && p < 0.4) animateCatAccumulation(2);
            else if (p >= 0.4 && p < 0.6) animateCatAccumulation(3);
            else if (p >= 0.6 && p < 0.8) animateCatAccumulation(4);
            else animateCatAccumulation(500);
          },
        },
      });

      // Logika Akumulasi Berdasarkan Progress Scroll (5 Section)
      gsap.to(spreadProgress.current, {
        scrollTrigger: {
          trigger: containerRef.current,
          start: "top top",
          end: "bottom bottom",
          scrub: true,
          onUpdate: (self) => {
            const p = self.progress;

            // Mengatur akumulasi kemunculan jumlah kucing (Tetap sama)
            if (p < 0.2) animateCatAccumulation(1);
            else if (p >= 0.2 && p < 0.4) animateCatAccumulation(2);
            else if (p >= 0.4 && p < 0.6) animateCatAccumulation(3);
            else if (p >= 0.6 && p < 0.8) animateCatAccumulation(4);
            else animateCatAccumulation(500);

            // LOGIKA PENGATUR JARAK:
            // Jika belum sampai section 5 (p < 0.8), buat jarak renggang (2.0)
            // Begitu masuk section 5 (p >= 0.8), animasikan merapat secara mulus ke angka 1.0
            if (p < 0.8) {
              gsap.to(spreadProgress.current, {
                value: 2.0,
                overwrite: "auto",
                duration: 0.2,
              });
            } else {
              gsap.to(spreadProgress.current, {
                value: 1.0,
                overwrite: "auto",
                duration: 0.5,
              });
            }
          },
        },
      });
      // LOGIKA UTAMA: Mengatur scale berdasarkan JUMLAH kucing aktif
      function animateCatAccumulation(maxActiveCount) {
        const targetScale = maxActiveCount === 500 ? 0.3 : 0.7;

        groupRefs.current.forEach((ref, index) => {
          if (ref) {
            // Jika index kucing saat ini kurang dari jumlah yang harus aktif, maka munculkan
            const isVisible = index < maxActiveCount;

            gsap.to(ref.scale, {
              x: isVisible ? targetScale : 0,
              y: isVisible ? targetScale : 0,
              z: isVisible ? targetScale : 0,
              duration: 0.5,
              overwrite: "auto",
            });
          }
        });
      }
    },
    { scope: containerRef },
  );

  useFrame((state) => {
    state.camera.position.set(0, 2.0, 4.0);
    state.camera.lookAt(0, 0, 0);
    state.camera.updateProjectionMatrix();

    // Jalankan perulangan untuk memperbarui posisi jarak tiap objek kucing yang aktif
    CAT_LIST.forEach((cat, index) => {
      const ref = groupRefs.current[index];
      if (ref) {
        // Kita abaikan kucing pertama (index 0) agar dia mutlak diam terkunci di tengah (0, -0.5, 0)
        if (index === 0) return;

        // Kucing lainnya (1 s/d 499) koordinat X dan Z nya dikalikan dengan spreadProgress dinamis kita
        ref.position.x = cat.position.x * spreadProgress.current.value;
        ref.position.z = cat.position.z * spreadProgress.current.value;
        // Sumbu Y tidak dikalikan agar tingginya tidak ikut melambung ke atas langit
        ref.position.y = cat.position.y;
      }
    });
  });

  return (
    <group ref={masterGroupRef}>
      {catsToRender.map((cat, index) => (
        <group
          key={index}
          ref={(el) => (groupRefs.current[index] = el)}
          position={cat.position}
          scale={index === 0 ? [0.3, 0.3, 0.3] : [0, 0, 0]}
        >
          <primitive object={cat.scene} />
        </group>
      ))}
    </group>
  );
}
export function SongCountScene() {
  const containerRef = useRef();
  const audioRef = useRef(null);

  useEffect(() => {
    // Trik Autoplay Modern: Karena browser zaman sekarang memblokir autoplay suara,
    // kita pancing agar lagu berputar begitu user pertama kali menyentuh atau men-scroll layar.
    const playAudio = () => {
      if (audioRef.current) {
        audioRef.current
          .play()
          .catch((err) =>
            console.log("Autoplay diblokir browser, butuh interaksi user."),
          );
        // Setelah berhasil berputar sekali, hapus event listener-nya biar gak trigger terus-menerus
        window.removeEventListener("scroll", playAudio);
        window.removeEventListener("click", playAudio);
      }
    };

    window.addEventListener("scroll", playAudio);
    window.addEventListener("click", playAudio);

    return () => {
      window.removeEventListener("scroll", playAudio);
      window.removeEventListener("click", playAudio);
    };
  }, []);
  return (
    <div ref={containerRef} className="bg-neutral-950 text-white relative">
      
      <audio ref={audioRef} src="/public/Models/sound.m4a" loop autoPlay />
      <div className="fixed top-0 left-0 w-full h-screen z-10">
        <Canvas camera={{ position: [0, 0, 5], fov: 45 }}>
          <ambientLight intensity={1.5} />
          <directionalLight position={[5, 5, 5]} intensity={2} />
          <Suspense fallback={null}>
            <SceneContent containerRef={containerRef} />
          </Suspense>
        </Canvas>
      </div>
      <section className="h-screen w-full flex justify-center items-center px-20 relative z-20">
        <div className="max-w-md ">
          <h2 className="text-7xl font-bold font-serif">Lord I'm One</h2>
        </div>
      </section>

      <section className="h-screen w-full flex justify-center items-center px-20 relative z-20">
        <div className="max-w-md ">
          <h2 className="text-7xl font-bold font-serif">Lord I'm Two</h2>
        </div>
      </section>

      <section className="h-screen w-full flex justify-center items-center px-20 relative z-20">
        <div className="max-w-md ">
          <h2 className="text-7xl font-bold font-serif">Lord I'm Three</h2>
        </div>
      </section>
      <section className="h-screen w-full flex justify-center items-center px-20 relative z-20">
        <div className="max-w-md ">
          <h2 className="text-7xl font-bold font-serif">Lord I'm Four</h2>
        </div>
      </section>

      <section className="h-screen w-full flex justify-center items-center px-20 relative z-20 ">
        <div className="max-w-md ">
          <h2 className="text-7xl font-bold font-serif">Lord I'm 500</h2>
        </div>
      </section>
    </div>
  );
}

// Preload list model unik
useGLTF.preload("/Models/cat_01.glb");
useGLTF.preload("/Models/cat_02.glb");
useGLTF.preload("/Models/cat_03.glb");
