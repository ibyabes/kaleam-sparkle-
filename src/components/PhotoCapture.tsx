import { useRef, useState } from "react";
import { Camera, Upload, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface PhotoCaptureProps {
  onPhotoCapture: (file: File) => void;
  preview: string | null;
  onRemove: () => void;
  label?: string;
  className?: string;
}

const PhotoCapture = ({
  onPhotoCapture,
  preview,
  onRemove,
  label = "Add Photo",
  className,
}: PhotoCaptureProps) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && file.type.startsWith("image/")) {
      onPhotoCapture(file);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);

    const file = e.dataTransfer.files?.[0];
    if (file && file.type.startsWith("image/")) {
      onPhotoCapture(file);
    }
  };

  if (preview) {
    return (
      <div className={cn("relative group", className)}>
        <img
          src={preview}
          alt="Vehicle"
          className="w-full h-64 object-cover rounded-2xl"
        />
        <Button
          variant="destructive"
          size="icon"
          className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity rounded-full"
          onClick={onRemove}
        >
          <X className="h-4 w-4" />
        </Button>
      </div>
    );
  }

  return (
    <div
      className={cn(
        "border-2 border-dashed rounded-2xl p-8 text-center transition-all cursor-pointer",
        isDragging
          ? "border-primary bg-primary/5"
          : "border-border hover:border-primary/50",
        className
      )}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      onClick={() => fileInputRef.current?.click()}
    >
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={handleFileChange}
      />

      <div className="flex flex-col items-center space-y-4">
        <div className="p-4 rounded-full bg-primary/10">
          <Camera className="h-8 w-8 text-primary" />
        </div>

        <div>
          <p className="text-sm font-medium mb-1">{label}</p>
          <p className="text-xs text-muted-foreground">
            Tap to take photo or upload
          </p>
        </div>

        <div className="flex gap-2 text-xs text-muted-foreground">
          <Camera className="h-4 w-4" />
          <Upload className="h-4 w-4" />
        </div>
      </div>
    </div>
  );
};

export default PhotoCapture;
