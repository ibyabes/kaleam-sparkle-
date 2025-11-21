import apiClient from './apiClient';

export enum StorageBucket {
  VEHICLE_PHOTOS = 'vehicle-photos',
  COMPANY_LOGOS = 'company-logos',
  EXPENSE_RECEIPTS = 'expense-receipts',
  WORK_ORDER_PHOTOS = 'work-order-photos',
}

export interface UploadFileResponse {
  path: string;
  url: string;
}

export const storageApi = {
  async uploadFile(
    bucket: StorageBucket,
    file: File,
    customPath?: string,
  ): Promise<UploadFileResponse> {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('bucket', bucket);
    if (customPath) {
      formData.append('path', customPath);
    }

    const { data } = await apiClient.post<UploadFileResponse>('/storage/upload', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });

    return data;
  },

  getFileUrl(path: string): string {
    const baseURL = import.meta.env.VITE_API_URL || 'http://localhost:3000';
    return `${baseURL}/storage/${path}`;
  },

  async deleteFile(path: string): Promise<void> {
    await apiClient.delete(`/storage/${path}`);
  },
};

