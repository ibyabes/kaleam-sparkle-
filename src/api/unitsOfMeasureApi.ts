import apiClient from './apiClient';

export interface UnitOfMeasure {
  id: string;
  organizationId: string;
  unitCode: string;
  name: string;
  nameAr?: string | null;
  abbreviation?: string | null;
  abbreviationAr?: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreateUnitOfMeasureDto {
  name: string;
  nameAr?: string | null;
  abbreviation?: string | null;
  abbreviationAr?: string | null;
}

export interface UpdateUnitOfMeasureDto extends Partial<CreateUnitOfMeasureDto> {
  isActive?: boolean;
}

export const unitsOfMeasureApi = {
  async getAll(): Promise<UnitOfMeasure[]> {
    const { data } = await apiClient.get<UnitOfMeasure[]>('/units-of-measure');
    return Array.isArray(data) ? data : [];
  },

  async getById(id: string): Promise<UnitOfMeasure> {
    const { data } = await apiClient.get<UnitOfMeasure>(`/units-of-measure/${id}`);
    return data;
  },

  async create(unit: CreateUnitOfMeasureDto): Promise<UnitOfMeasure> {
    const { data } = await apiClient.post<UnitOfMeasure>('/units-of-measure', unit);
    return data;
  },

  async update(id: string, unit: UpdateUnitOfMeasureDto): Promise<UnitOfMeasure> {
    const { data } = await apiClient.patch<UnitOfMeasure>(`/units-of-measure/${id}`, unit);
    return data;
  },

  async delete(id: string): Promise<void> {
    await apiClient.delete(`/units-of-measure/${id}`);
  },
};

