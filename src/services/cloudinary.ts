export const DEFAULT_CLOUDINARY_CLOUD_NAME = 'demo';
export const DEFAULT_CLOUDINARY_UPLOAD_PRESET = 'docs_upload_example_preset';

export interface UploadResult {
  url: string;
  publicId: string;
}

/**
 * Compresses an image client-side before uploading to optimize bandwidth
 */
export async function compressImage(file: File, maxWidth = 1200, maxHeight = 1200, quality = 0.75): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = (event) => {
      const img = new Image();
      img.src = event.target?.result as string;
      img.onload = () => {
        let width = img.width;
        let height = img.height;

        if (width > height) {
          if (width > maxWidth) {
            height = Math.round((height * maxWidth) / width);
            width = maxWidth;
          }
        } else {
          if (height > maxHeight) {
            width = Math.round((width * maxHeight) / height);
            height = maxHeight;
          }
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(file);
          return;
        }

        ctx.drawImage(img, 0, 0, width, height);
        canvas.toBlob(
          (blob) => {
            if (blob) {
              resolve(blob);
            } else {
              resolve(file);
            }
          },
          'image/jpeg',
          quality
        );
      };
      img.onerror = () => resolve(file);
    };
    reader.onerror = () => resolve(file);
  });
}

/**
 * Upload image to Cloudinary (using preset or fallback data URL for offline/demo)
 */
export async function uploadToCloudinary(file: File | Blob): Promise<UploadResult> {
  const metaEnv = (import.meta as any).env || {};
  const cloudName = metaEnv.VITE_CLOUDINARY_CLOUD_NAME || DEFAULT_CLOUDINARY_CLOUD_NAME;
  const uploadPreset = metaEnv.VITE_CLOUDINARY_UPLOAD_PRESET || DEFAULT_CLOUDINARY_UPLOAD_PRESET;

  try {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('upload_preset', uploadPreset);
    formData.append('folder', 'flat_expenses');

    const res = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, {
      method: 'POST',
      body: formData,
    });

    if (!res.ok) {
      throw new Error(`Cloudinary upload failed with status ${res.status}`);
    }

    const data = await res.json();
    return {
      url: data.secure_url || data.url,
      publicId: data.public_id,
    };
  } catch (err) {
    console.warn('Cloudinary upload warning. Creating local optimized preview data URL fallback:', err);
    // Return a base64 Data URL fallback so the image is never lost even if external Cloudinary preset is unconfigured or offline
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        resolve({
          url: reader.result as string,
          publicId: `local-${Date.now()}`,
        });
      };
      reader.readAsDataURL(file);
    });
  }
}
