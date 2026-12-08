import axios from 'axios';
import type { Car } from '../models/Car';
import type { CarFormValues } from '../models/CarFormValues';
import type { CarPhoto } from '../models/CarPhoto';
import type { Feature } from '../models/Feature';
import { apiClient } from '../api/apiClient';
import type { CarQuery } from "../models/CarQuery";
import type { PagedResult } from "../models/PagedResult";

function createServiceError(error: unknown, defaultMessage: string): Error {
  if (axios.isAxiosError(error)) {
    if (error.response) {
      return new Error(
        `${defaultMessage} Status: ${error.response.status}.`,
        { cause: error },
      );
    }
    if (error.request) {
      return new Error('Brak odpowiedzi z serwera.', { cause: error });
    }
    return new Error(error.message, { cause: error });
  }

  if (error instanceof Error) {
    return new Error(error.message, { cause: error });
  }

  return new Error(defaultMessage);
}

export async function getCars(
  query: CarQuery,
  signal?: AbortSignal,
): Promise<PagedResult<Car>> {
  try {
    const params = new URLSearchParams();
    params.set("pageNumber", String(query.pageNumber));
    params.set("pageSize", String(query.pageSize));

    if (query.search.trim()) {
      params.set("search", query.search.trim());
    }
    if (query.fuelType) {
      params.set("fuelType", query.fuelType);
    }
    if (query.bodyType) {
      params.set("bodyType", query.bodyType);
    }
    if (query.sortBy) {
      params.set("sortBy", query.sortBy);
    }
    if (query.sortDirection) {
      params.set("sortDirection", query.sortDirection);
    }
    for (const featureId of query.featureIds) {
      params.append("featureIds", featureId);
    }

    const response = await apiClient.get<PagedResult<Car>>(
      `/cars?${params.toString()}`,
      { signal },
    );

    return response.data;
  } catch (error) {
    if (axios.isCancel(error)) {
      throw error;
    }
    throw createServiceError(error, "Nie udało się pobrać samochodów.");
  }
}

export async function getCarById(
  id: string,
  signal?: AbortSignal,
): Promise<Car> {
  try {
    const response = await apiClient.get<Car>(`/cars/${id}`, { signal });
    return response.data;
  } catch (error) {
    if (axios.isCancel(error)) {
      throw error;
    }
    throw createServiceError(error, 'Nie udało się pobrać samochodu.');
  }
}

export async function getFeatures(signal?: AbortSignal): Promise<Feature[]> {
  try {
    const response = await apiClient.get<Feature[]>('/features', { signal });
    return response.data;
  } catch (error) {
    if (axios.isCancel(error)) {
      throw error;
    }
    throw createServiceError(error, 'Nie udało się pobrać wyposażenia.');
  }
}

export async function createCar(values: CarFormValues): Promise<Car> {
  try {
    const { featureIds, ...carData } = values;
    const response = await apiClient.post<Car>('/cars', carData);
    const createdCar = response.data;

    await updateCarFeatures(createdCar.id, featureIds);
    return await getCarById(createdCar.id);
  } catch (error) {
    throw createServiceError(error, 'Nie udało się utworzyć samochodu.');
  }
}

export async function updateCar(
  id: string,
  values: CarFormValues,
): Promise<void> {
  try {
    const { featureIds, ...carData } = values;
    await apiClient.put(`/cars/${id}`, carData);
    await updateCarFeatures(id, featureIds);
  } catch (error) {
    throw createServiceError(error, 'Nie udało się zaktualizować samochodu.');
  }
}

export async function deleteCar(id: string): Promise<void> {
  try {
    await apiClient.delete(`/cars/${id}`);
  } catch (error) {
    throw createServiceError(error, 'Nie udało się usunąć samochodu.');
  }
}

export async function updateCarFeatures(
  carId: string,
  featureIds: string[],
): Promise<void> {
  try {
    await apiClient.put(`/cars/${carId}/features`, { featureIds });
  } catch (error) {
    throw createServiceError(error, 'Nie udało się zaktualizować wyposażenia.');
  }
}

export async function uploadCarPhoto(
  carId: string,
  file: File,
): Promise<CarPhoto> {
  try {
    const formData = new FormData();
    formData.append('file', file);

    const response = await apiClient.post<CarPhoto>(
      `/cars/${carId}/photos`,
      formData,
    );
    return response.data;
  } catch (error) {
    throw createServiceError(error, 'Nie udało się wysłać zdjęcia.');
  }
}

export async function deleteCarPhoto(
  carId: string,
  photoId: string,
): Promise<void> {
  try {
    await apiClient.delete(`/cars/${carId}/photos/${photoId}`);
  } catch (error) {
    throw createServiceError(error, 'Nie udało się usunąć zdjęcia.');
  }
}