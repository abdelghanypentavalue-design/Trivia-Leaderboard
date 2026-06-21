import { useRef, useState } from 'react';
import { Upload, X, Loader2, Image as ImageIcon, Film } from 'lucide-react';
import { useMediaUpload } from '../../hooks/useMediaUpload';
import toast from 'react-hot-toast';

interface MediaUploadFieldProps {
  label: string;
  hint?: string;
  value?: string;
  onChange: (url: string) => void;
  accept: string;
  type?: 'image' | 'video';
}

export function MediaUploadField({
  label,
  hint,
  value,
  onChange,
  accept,
  type = 'image',
}: MediaUploadFieldProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const { uploadFile } = useMediaUpload();
  const [uploading, setUploading] = useState(false);

  const handleFile = async (file: File) => {
    setUploading(true);
    try {
      const url = await uploadFile(file);
      onChange(url);
      toast.success(`${label} uploaded`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  const isVideo = type === 'video' || accept.includes('video');

  return (
    <div className="space-y-2">
      <label className="form-label">{label}</label>

      {value ? (
        <div className="relative rounded-xl border border-purple-500/25 bg-purple-500/5 overflow-hidden">
          {isVideo ? (
            <video src={value} className="w-full max-h-40 object-cover" controls />
          ) : (
            <img src={value} alt={label} className="w-full max-h-40 object-contain bg-black/20" />
          )}
          <div className="flex items-center justify-between gap-2 p-3 border-t border-purple-500/20">
            <p className="text-xs text-purple-400/70 truncate flex-1">{value}</p>
            <button
              type="button"
              onClick={() => onChange('')}
              className="p-1.5 rounded-lg text-red-400 hover:bg-red-500/10"
              title="Remove"
            >
              <X size={16} />
            </button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={uploading}
          className="w-full flex flex-col items-center justify-center gap-2 p-8 rounded-xl border-2 border-dashed border-purple-500/30 hover:border-purple-400/50 hover:bg-purple-500/5 transition-all disabled:opacity-50"
        >
          {uploading ? (
            <Loader2 size={28} className="text-purple-400 animate-spin" />
          ) : isVideo ? (
            <Film size={28} className="text-purple-400" />
          ) : (
            <ImageIcon size={28} className="text-purple-400" />
          )}
          <span className="text-sm text-purple-300 font-medium">
            {uploading ? 'Uploading…' : 'Click to upload from your computer'}
          </span>
          <span className="text-xs text-purple-400/50">Max 50 MB</span>
        </button>
      )}

      <input
        ref={inputRef}
        type="file"
        accept={accept}
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) void handleFile(file);
        }}
      />

      {!value && (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={uploading}
          className="text-xs text-purple-400 hover:text-purple-300 flex items-center gap-1"
        >
          <Upload size={12} />
          Browse files
        </button>
      )}

      {hint && <p className="text-xs text-purple-400/60">{hint}</p>}
    </div>
  );
}
