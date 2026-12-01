import { useEffect } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { Link, useNavigate, useParams } from 'react-router';
import type { CarFormValues } from '../models/CarFormValues';
import { getCarById, getFeatures, updateCar } from '../services/carService';
import { queryKeys } from '../queries/queryKeys';

export default function EditCarPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const carId = id ?? '';
  const queryClient = useQueryClient();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<CarFormValues>({
    defaultValues: {
      brand: '',
      model: '',
      doorsNumber: 5,
      luggageCapacity: 0,
      engineCapacity: 0,
      fuelType: 0,
      productionDate: '',
      averageFuelConsumption: 0,
      bodyType: 0,
      featureIds: [],
    },
  });

  const {
    data: car,
    isPending: isCarPending,
    isError: isCarError,
    error: carError,
  } = useQuery({
    queryKey: queryKeys.car(carId),
    queryFn: ({ signal }) => getCarById(carId, signal),
    enabled: Boolean(id),
  });

  const {
    data: features = [],
    isPending: areFeaturesPending,
    isError: areFeaturesError,
    error: featuresError,
  } = useQuery({
    queryKey: queryKeys.features,
    queryFn: ({ signal }) => getFeatures(signal),
  });

  useEffect(() => {
    if (!car) {
      return;
    }

    reset({
      brand: car.brand,
      model: car.model,
      doorsNumber: car.doorsNumber,
      luggageCapacity: car.luggageCapacity,
      engineCapacity: car.engineCapacity,
      fuelType: car.fuelType,
      productionDate: car.productionDate.substring(0, 10),
      averageFuelConsumption: car.averageFuelConsumption,
      bodyType: car.bodyType,
      featureIds: car.features.map((feature) => feature.id),
    });
  }, [car, reset]);

  const updateMutation = useMutation({
    mutationFn: (values: CarFormValues) => updateCar(carId, values),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.cars });
      queryClient.invalidateQueries({ queryKey: queryKeys.car(carId) });
      navigate(`/cars/${carId}`);
    },
  });

  function onSubmit(values: CarFormValues) {
    updateMutation.mutate(values);
  }

  if (!id) {
    return (
      <section>
        <h1>Błąd</h1>
        <p className="alert alert-danger">Brak identyfikatora samochodu.</p>
        <Link className="btn btn-secondary" to="/cars">
          Wróć do listy
        </Link>
      </section>
    );
  }

  if (isCarPending) {
    return <p>Ładowanie samochodu...</p>;
  }

  if (isCarError) {
    return (
      <section>
        <h1>Błąd</h1>
        <p className="alert alert-danger">{carError.message}</p>
        <Link className="btn btn-secondary" to="/cars">
          Wróć do listy
        </Link>
      </section>
    );
  }

  if (!car) {
    return (
      <section>
        <h1>Nie znaleziono samochodu</h1>
        <Link className="btn btn-secondary" to="/cars">
          Wróć do listy
        </Link>
      </section>
    );
  }

  return (
    <section>
      <h1 className="mb-4">Edytuj samochód</h1>

      {updateMutation.isError && (
        <p className="alert alert-danger">{updateMutation.error.message}</p>
      )}

      <form className="card p-4" onSubmit={handleSubmit(onSubmit)}>
        <div className="mb-3">
          <label className="form-label">Marka</label>
          <input
            className="form-control"
            {...register('brand', {
              required: 'Marka jest wymagana',
              minLength: {
                value: 2,
                message: 'Marka musi mieć co najmniej 2 znaki',
              },
            })}
          />
          {errors.brand && (
            <div className="text-danger">{errors.brand.message}</div>
          )}
        </div>

        <div className="mb-3">
          <label className="form-label">Model</label>
          <input
            className="form-control"
            {...register('model', {
              required: 'Model jest wymagany',
              minLength: { value: 1, message: 'Podaj model samochodu' },
            })}
          />
          {errors.model && (
            <div className="text-danger">{errors.model.message}</div>
          )}
        </div>

        <div className="mb-3">
          <label className="form-label">Liczba drzwi</label>
          <input
            className="form-control"
            type="number"
            {...register('doorsNumber', {
              valueAsNumber: true,
              required: 'Podaj liczbę drzwi',
              min: { value: 2, message: 'Minimum 2 drzwi' },
              max: { value: 5, message: 'Maksimum 5 drzwi' },
            })}
          />
          {errors.doorsNumber && (
            <div className="text-danger">{errors.doorsNumber.message}</div>
          )}
        </div>

        <div className="mb-3">
          <label className="form-label">Pojemność bagażnika [l]</label>
          <input
            className="form-control"
            type="number"
            {...register('luggageCapacity', {
              valueAsNumber: true,
              required: 'Podaj pojemność bagażnika',
              min: { value: 0, message: 'Wartość nie może być ujemna' },
            })}
          />
          {errors.luggageCapacity && (
            <div className="text-danger">{errors.luggageCapacity.message}</div>
          )}
        </div>

        <div className="mb-3">
          <label className="form-label">Pojemność silnika [cm³]</label>
          <input
            className="form-control"
            type="number"
            {...register('engineCapacity', {
              valueAsNumber: true,
              required: 'Podaj pojemność silnika',
              min: { value: 1, message: 'Wartość musi być dodatnia' },
            })}
          />
          {errors.engineCapacity && (
            <div className="text-danger">{errors.engineCapacity.message}</div>
          )}
        </div>

        <div className="mb-3">
          <label className="form-label">Rodzaj paliwa</label>
          <select
            className="form-select"
            {...register('fuelType', { valueAsNumber: true })}
          >
            <option value="0">Petrol</option>
            <option value="1">Diesel</option>
            <option value="2">Hybrid</option>
            <option value="3">Electric</option>
            <option value="4">LPG</option>
          </select>
        </div>

        <div className="mb-3">
          <label className="form-label">Data produkcji</label>
          <input
            className="form-control"
            type="date"
            {...register('productionDate', {
              required: 'Podaj datę produkcji',
            })}
          />
          {errors.productionDate && (
            <div className="text-danger">{errors.productionDate.message}</div>
          )}
        </div>

        <div className="mb-3">
          <label className="form-label">Średnie spalanie [l/100 km]</label>
          <input
            className="form-control"
            type="number"
            step="0.1"
            {...register('averageFuelConsumption', {
              valueAsNumber: true,
              required: 'Podaj średnie spalanie',
              min: { value: 0.1, message: 'Wartość musi być dodatnia' },
            })}
          />
          {errors.averageFuelConsumption && (
            <div className="text-danger">
              {errors.averageFuelConsumption.message}
            </div>
          )}
        </div>

        <div className="mb-3">
          <label className="form-label">Typ nadwozia</label>
          <select
            className="form-select"
            {...register('bodyType', { valueAsNumber: true })}
          >
            <option value="0">Hatchback</option>
            <option value="1">Sedan</option>
            <option value="2">Kombi</option>
            <option value="3">SUV</option>
            <option value="4">Roadster</option>
          </select>
        </div>

        <div className="mb-4">
          <label className="form-label">Wyposażenie</label>
          {areFeaturesPending && <p>Ładowanie wyposażenia...</p>}
          {areFeaturesError && (
            <p className="text-danger">{featuresError.message}</p>
          )}
          {!areFeaturesPending && !areFeaturesError && (
            <div className="row">
              {features.map((feature) => (
                <div className="col-md-6" key={feature.id}>
                  <label className="form-check">
                    <input
                      className="form-check-input"
                      type="checkbox"
                      value={feature.id}
                      {...register('featureIds')}
                    />
                    <span className="form-check-label">{feature.name}</span>
                  </label>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="d-flex gap-2">
          <button
            className="btn btn-primary"
            type="submit"
            disabled={updateMutation.isPending}
          >
            {updateMutation.isPending ? 'Zapisywanie...' : 'Zapisz zmiany'}
          </button>
          <Link className="btn btn-secondary" to={`/cars/${carId}`}>
            Anuluj
          </Link>
        </div>
      </form>
    </section>
  );
}