// three'ye bağımlı olmayan küçük parça: 3B paket daha inerken LTC tablosunun indirilmesini başlatabilmek için
let pending: Promise<ArrayBuffer> | null = null;

export const fetchLtc = () =>
  (pending ??= fetch(`${process.env.NEXT_PUBLIC_BASE_PATH}/ltc.bin`).then((r) => {
    if (!r.ok) throw new Error(`ltc.bin: ${r.status}`);
    return r.arrayBuffer();
  }));
