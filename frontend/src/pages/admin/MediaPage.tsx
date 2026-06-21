import { useState, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { Upload, Copy, Check, Image, Film, Music } from 'lucide-react';
import { useDropzone } from 'react-dropzone';
import { AdminLayout } from '../../components/layout/AdminLayout';
import { Button } from '../../components/ui/Button';
import { useMediaUpload } from '../../hooks/useMediaUpload';
import toast from 'react-hot-toast';

interface UploadedFile {
  name: string;
  url: string;
  type: string;
}

export default function MediaPage() {
  const { t } = useTranslation();
  const { uploadFile } = useMediaUpload();
  const [uploading, setUploading] = useState(false);
  const [uploads, setUploads] = useState<UploadedFile[]>([]);
  const [copiedUrl, setCopiedUrl] = useState<string | null>(null);

  const onDrop = useCallback(async (acceptedFiles: File[]) => {
    const file = acceptedFiles[0];
    if (!file) return;

    setUploading(true);
    try {
      const url = await uploadFile(file);
      setUploads((prev) => [{ name: file.name, url, type: file.type }, ...prev]);
      toast.success('File uploaded successfully');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setUploading(false);
    }
  }, [uploadFile]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'image/*': ['.jpeg', '.jpg', '.png', '.gif', '.webp', '.svg'],
      'video/*': ['.mp4', '.webm', '.mov'],
      'audio/*': ['.mp3', '.wav', '.ogg', '.m4a'],
    },
    maxSize: 50 * 1024 * 1024,
    multiple: false,
    disabled: uploading,
  });

  const copyUrl = async (url: string) => {
    await navigator.clipboard.writeText(url);
    setCopiedUrl(url);
    toast.success('URL copied to clipboard');
    setTimeout(() => setCopiedUrl(null), 2000);
  };

  const getIcon = (type: string) => {
    if (type.startsWith('video/')) return <Film size={18} />;
    if (type.startsWith('audio/')) return <Music size={18} />;
    return <Image size={18} />;
  };

  return (
    <AdminLayout>
      <div className="space-y-6 max-w-3xl">
        <div>
          <h1 className="text-2xl font-display font-bold gradient-text">{t('nav.media')}</h1>
          <p className="text-sm text-purple-400/60 mt-1">
            Upload images, videos, and audio for events and questions
          </p>
        </div>

        <div
          {...getRootProps()}
          className={`
            border-2 border-dashed rounded-2xl p-12 text-center cursor-pointer transition-all
            ${isDragActive
              ? 'border-purple-400 bg-purple-500/10'
              : 'border-purple-500/30 hover:border-purple-400/50 hover:bg-purple-500/5'
            }
            ${uploading ? 'opacity-50 pointer-events-none' : ''}
          `}
        >
          <input {...getInputProps()} />
          <Upload size={40} className="mx-auto text-purple-400 mb-4" />
          <p className="text-purple-200 font-medium mb-1">
            {isDragActive ? 'Drop file here' : 'Drag & drop or click to upload'}
          </p>
          <p className="text-purple-400/50 text-sm">
            Images, videos, audio — max 50 MB
          </p>
          {uploading && (
            <p className="text-purple-300 text-sm mt-4 animate-pulse">Uploading...</p>
          )}
        </div>

        {uploads.length > 0 && (
          <div className="space-y-3">
            <h2 className="text-sm font-semibold text-purple-300">Recent Uploads</h2>
            {uploads.map((file) => (
              <div
                key={file.url}
                className="card flex items-center gap-4 p-4"
              >
                <div className="w-10 h-10 rounded-xl bg-purple-500/20 flex items-center justify-center text-purple-400 flex-shrink-0">
                  {getIcon(file.type)}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-purple-100 truncate">{file.name}</p>
                  <p className="text-xs text-purple-400/50 truncate">{file.url}</p>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  icon={copiedUrl === file.url ? <Check size={14} /> : <Copy size={14} />}
                  onClick={() => copyUrl(file.url)}
                >
                  Copy URL
                </Button>
              </div>
            ))}
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
