/**
 * บีบอัดไฟล์รูปให้ไม่เกิน maxBytes (ใช้ canvas + JPEG quality)
 * ถ้ารูปเล็กกว่าอยู่แล้ว จะคืนไฟล์เดิม
 * @param {File} file - ไฟล์รูปจาก input
 * @param {number} maxBytes - ขนาดสูงสุด (bytes), ค่าเริ่มต้น 3MB
 * @returns {Promise<File>} ไฟล์เดิมหรือไฟล์ที่บีบอัดแล้ว (ชนิด image/jpeg)
 */
export function compressImageToMaxBytes(file, maxBytes = 3 * 1024 * 1024) {
    if (!file || !file.type.startsWith('image/')) {
        return Promise.resolve(file);
    }
    if (file.size <= maxBytes) {
        return Promise.resolve(file);
    }

    return new Promise((resolve, reject) => {
        const img = document.createElement('img');
        const url = URL.createObjectURL(file);

        img.onload = () => {
            URL.revokeObjectURL(url);
            const canvas = document.createElement('canvas');
            const ctx = canvas.getContext('2d');
            const MIN_DIM = 640;
            const TARGET_BYTES = maxBytes * 0.95; // เป้าหมายต่ำกว่า limit เล็กน้อย

            let width = img.naturalWidth;
            let height = img.naturalHeight;

            function drawAtSize(w, h) {
                canvas.width = w;
                canvas.height = h;
                ctx.drawImage(img, 0, 0, w, h);
            }

            function tryBlob(quality, onDone) {
                canvas.toBlob(
                    (blob) => {
                        if (!blob) {
                            onDone(null);
                            return;
                        }
                        if (blob.size <= TARGET_BYTES) {
                            onDone(blob);
                            return;
                        }
                        onDone(blob);
                    },
                    'image/jpeg',
                    quality
                );
            }

            function runQualityStep(w, h, quality) {
                drawAtSize(w, h);
                tryBlob(quality, (blob) => {
                    if (blob && blob.size <= TARGET_BYTES) {
                        const name = file.name.replace(/\.[^.]+$/i, '.jpg');
                        resolve(new File([blob], name, { type: 'image/jpeg', lastModified: Date.now() }));
                        return;
                    }
                    if (quality > 0.25) {
                        runQualityStep(w, h, Math.max(0.25, quality - 0.2));
                        return;
                    }
                    // ลดความละเอียดแล้วลองใหม่
                    const nextW = Math.max(MIN_DIM, Math.round(w * 0.7));
                    const nextH = Math.max(MIN_DIM, Math.round(h * 0.7));
                    if (nextW >= MIN_DIM && nextH >= MIN_DIM && (nextW < w || nextH < h)) {
                        runQualityStep(nextW, nextH, 0.85);
                        return;
                    }
                    // ลองครั้งสุดท้ายที่ความละเอียดต่ำสุด (800px ด้านยาว)
                    const lastMax = 800;
                    if ((w > lastMax || h > lastMax) && (w > MIN_DIM || h > MIN_DIM)) {
                        let lastW = w;
                        let lastH = h;
                        if (w > h) {
                            lastW = Math.max(MIN_DIM, lastMax);
                            lastH = Math.max(MIN_DIM, Math.round((h * lastW) / w));
                        } else {
                            lastH = Math.max(MIN_DIM, lastMax);
                            lastW = Math.max(MIN_DIM, Math.round((w * lastH) / h));
                        }
                        runQualityStep(lastW, lastH, 0.3);
                        return;
                    }
                    // ส่งคืน blob ล่าสุด (อาจยังเกินเล็กน้อย)
                    if (blob) {
                        const name = file.name.replace(/\.[^.]+$/i, '.jpg');
                        resolve(new File([blob], name, { type: 'image/jpeg', lastModified: Date.now() }));
                    } else {
                        resolve(file);
                    }
                });
            }

            // เริ่มที่ความละเอียดไม่เกิน 1600px เพื่อให้บีบอัดได้ง่าย
            const maxDim = 1600;
            if (width > maxDim || height > maxDim) {
                if (width > height) {
                    height = Math.round((height * maxDim) / width);
                    width = maxDim;
                } else {
                    width = Math.round((width * maxDim) / height);
                    height = maxDim;
                }
            }
            runQualityStep(width, height, 0.85);
        };

        img.onerror = () => {
            URL.revokeObjectURL(url);
            resolve(file);
        };
        img.src = url;
    });
}
