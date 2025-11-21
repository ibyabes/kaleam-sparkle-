import { useMutation, useQueryClient } from '@tanstack/react-query';
import { storageApi, StorageBucket } from '@/api/storageApi';
import { toast } from 'sonner';

export const useUploadFile = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ bucket, file, customPath }: { bucket: StorageBucket; file: File; customPath?: string }) =>
      storageApi.uploadFile(bucket, file, customPath),
    onSuccess: () => {
      queryClient.invalidateQueries();
    },
    onError: (error: any) => {
      toast.error('Upload failed', {
        description: error?.response?.data?.message || error?.message || 'Failed to upload file',
      });
    },
  });
};

export const useDeleteFile = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (path: string) => storageApi.deleteFile(path),
    onSuccess: () => {
      queryClient.invalidateQueries();
    },
    onError: (error: any) => {
      toast.error('Delete failed', {
        description: error?.response?.data?.message || error?.message || 'Failed to delete file',
      });
    },
  });
};

