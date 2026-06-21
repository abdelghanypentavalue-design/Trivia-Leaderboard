import { useCallback } from 'react';
import { ApiError } from '../lib/api';
import { getAdminAccessToken } from '../lib/auth';

const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'image/svg+xml'];
const VIDEO_TYPES = ['video/mp4', 'video/webm', 'video/quicktime'];
const ALLOWED_TYPES = [...IMAGE_TYPES, ...VIDEO_TYPES, 'audio/mpeg', 'audio/wav', 'audio/ogg', 'audio/mp4'];

export function useMediaUpload() {
  const uploadFile = useCallback(async (file: File): Promise<string> => {
    if (!ALLOWED_TYPES.includes(file.type)) {
      throw new Error('Invalid file type. Use images (JPG, PNG, GIF, WebP) or videos (MP4, WebM).');
    }
    if (file.size > 50 * 1024 * 1024) {
      throw new Error('File too large. Maximum size is 50 MB.');
    }

    const accessToken = await getAdminAccessToken();
    if (!accessToken) throw new Error('Please log in to upload files');

    const formData = new FormData();
    formData.append('file', file);

    const response = await fetch(
      `${import.meta.env.DEV ? '/api' : (import.meta.env.VITE_API_URL || 'http://localhost:3001/api')}/media/upload`,
      {
        method: 'POST',
        headers: { Authorization: `Bearer ${accessToken}` },
        body: formData,
      }
    );

    const body = await response.json().catch(() => ({})) as { url?: string; message?: string };
    if (!response.ok) {
      if (response.status === 401) {
        throw new Error('Session expired. Please log in again.');
      }
      throw new ApiError(response.status, body.message || 'Upload failed');
    }
    if (!body.url) throw new Error('No URL returned from upload');
    return body.url;
  }, []);

  return { uploadFile, allowedTypes: ALLOWED_TYPES };
}
