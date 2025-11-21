import apiClient from './apiClient';
import { Vehicle, CreateVehicleDto, UpdateVehicleDto } from '@/types';

export const vehiclesApi = {
  async getByCustomer(customerId: string): Promise<Vehicle[]> {
    const { data } = await apiClient.get<Vehicle[]>(`/customers/${customerId}/vehicles`);
    return data;
  },

  async getById(customerId: string, vehicleId: string): Promise<Vehicle> {
    const { data } = await apiClient.get<Vehicle>(`/customers/${customerId}/vehicles/${vehicleId}`);
    return data;
  },

  async create(customerId: string, vehicle: CreateVehicleDto): Promise<Vehicle> {
    const { data } = await apiClient.post<Vehicle>(`/customers/${customerId}/vehicles`, vehicle);
    return data;
  },

  async update(customerId: string, vehicleId: string, vehicle: UpdateVehicleDto): Promise<Vehicle> {
    const { data } = await apiClient.patch<Vehicle>(
      `/customers/${customerId}/vehicles/${vehicleId}`,
      vehicle
    );
    return data;
  },

  async delete(customerId: string, vehicleId: string): Promise<void> {
    await apiClient.delete(`/customers/${customerId}/vehicles/${vehicleId}`);
  },

  async uploadPhoto(customerId: string, vehicleId: string, file: File): Promise<Vehicle> {
    // First upload the file to storage
    const { storageApi, StorageBucket } = await import('./storageApi');
    const uploadResult = await storageApi.uploadFile(StorageBucket.VEHICLE_PHOTOS, file);
    
    // Then update the vehicle with the photo URL
    return this.update(customerId, vehicleId, { photoUrl: uploadResult.url });
  },
};

