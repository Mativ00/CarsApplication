import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useParams } from 'react-router';
import { getCarById, deleteCarPhoto } from '../services/carService';
import { queryKeys } from '../queries/queryKeys';
import { useAuthStore } from '../store/useAuthStore';
import { useCarUiStore } from '../store/useCarUiStore';
import { bodyTypeNames, fuelTypeNames } from '../models/Car';
import CarPhotoUpload from '../components/CarPhotoUpload';

export default function CarDetailsPage() {
  const { id } = useParams();
  const carId = id ?? '';
  const queryClient = useQueryClient();

  const user = useAuthStore((state) => state.user);
  const isAdmin = user?.roles.includes('Admin') ?? false;

  const favoriteCarIdsByUser = useCarUiStore(
    (state) => state.favoriteCarIdsByUser,
  );
  const toggleFavorite = useCarUiStore((state) => state.toggleFavorite);

  const favoriteCarIds = user ? (favoriteCarIdsByUser[user.id] ?? []) : [];

  const {
    data: car,
    isPending,
    isError,
    error,
  } = useQuery({
    queryKey: queryKeys.car(carId),
    queryFn: ({ signal }) => getCarById(carId, signal),
    enabled: Boolean(id),
  });

  const deletePhotoMutation = useMutation({
    mutationFn: (photoId: string) => deleteCarPhoto(carId, photoId),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: queryKeys.car(carId),
      });
    },
  });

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

  if (isPending) {
    return <p>Ładowanie samochodu...</p>;
  }

  if (isError) {
    return (
      <section>
        <h1>Błąd</h1>
        <p className="alert alert-danger">{error.message}</p>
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

  const isFavorite = favoriteCarIds.includes(car.id);
  const mainPhoto = car.photos.find((photo) => photo.isMain) ?? car.photos[0];

  function handleDeletePhoto(photoId: string) {
    const confirmed = window.confirm('Czy na pewno chcesz usunąć to zdjęcie?');
    if (!confirmed) {
      return;
    }
    deletePhotoMutation.mutate(photoId);
  }

  return (
    <section>
      <div className="d-flex justify-content-between align-items-center mb-4">
        <h1 className="mb-0">
          {car.brand} {car.model}
        </h1>

        {user && (
          <button
            type="button"
            className={
              isFavorite ? 'btn btn-warning' : 'btn btn-outline-warning'
            }
            onClick={() => toggleFavorite(user.id, car.id)}
          >
            {isFavorite ? 'Ulubiony' : 'Dodaj do ulubionych'}
          </button>
        )}
      </div>

      {deletePhotoMutation.isError && (
        <p className="alert alert-danger">
          {deletePhotoMutation.error.message}
        </p>
      )}

      {mainPhoto ? (
        <div className="mb-4">
          <img
            className="img-fluid rounded shadow-sm"
            src={mainPhoto.url}
            alt={`${car.brand} ${car.model}`}
            style={{
              maxHeight: '420px',
              objectFit: 'cover',
              width: '100%',
            }}
          />
        </div>
      ) : (
        <div className="border rounded p-5 text-center bg-light mb-4">
          Brak zdjęcia
        </div>
      )}

      <div className="card mb-4">
        <div className="card-body">
          <h2 className="h5 mb-3">Dane samochodu</h2>
          <dl className="row mb-0">
            <dt className="col-sm-5">Marka</dt>
            <dd className="col-sm-7">{car.brand}</dd>
            <dt className="col-sm-5">Model</dt>
            <dd className="col-sm-7">{car.model}</dd>
            <dt className="col-sm-5">Liczba drzwi</dt>
            <dd className="col-sm-7">{car.doorsNumber}</dd>
            <dt className="col-sm-5">Pojemność bagażnika</dt>
            <dd className="col-sm-7">{car.luggageCapacity} l</dd>
            <dt className="col-sm-5">Pojemność silnika</dt>
            <dd className="col-sm-7">{car.engineCapacity} cm³</dd>
            <dt className="col-sm-5">Rodzaj paliwa</dt>
            <dd className="col-sm-7">
              {fuelTypeNames[car.fuelType] ?? 'Nieznany'}
            </dd>
            <dt className="col-sm-5">Data produkcji</dt>
            <dd className="col-sm-7">{car.productionDate.substring(0, 10)}</dd>
            <dt className="col-sm-5">Średnie spalanie</dt>
            <dd className="col-sm-7">{car.averageFuelConsumption} l/100 km</dd>
            <dt className="col-sm-5">Typ nadwozia</dt>
            <dd className="col-sm-7">
              {bodyTypeNames[car.bodyType] ?? 'Nieznany'}
            </dd>
          </dl>
        </div>
      </div>

      <div className="card mb-4">
        <div className="card-body">
          <h2 className="h5">Wyposażenie</h2>
          {car.features.length === 0 ? (
            <p className="mb-0">Brak przypisanego wyposażenia.</p>
          ) : (
            <div className="d-flex flex-wrap gap-2">
              {car.features.map((feature) => (
                <span className="badge text-bg-secondary" key={feature.id}>
                  {feature.name}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="card mb-4">
        <div className="card-body">
          <h2 className="h5 mb-3">Galeria zdjęć</h2>
          {car.photos.length === 0 ? (
            <p className="mb-0">Brak zdjęć samochodu.</p>
          ) : (
            <div className="row g-3">
              {car.photos.map((photo) => (
                <div className="col-6 col-md-4 col-lg-3" key={photo.id}>
                  <div className="card h-100">
                    <img
                      className="card-img-top"
                      src={photo.url}
                      alt={`Zdjęcie ${car.brand} ${car.model}`}
                      style={{ height: '150px', objectFit: 'cover' }}
                    />
                    <div className="card-body p-2">
                      {photo.isMain && (
                        <span className="badge text-bg-primary mb-2">
                          Główne
                        </span>
                      )}
                      {isAdmin && (
                        <button
                          type="button"
                          className="btn btn-sm btn-danger w-100"
                          disabled={deletePhotoMutation.isPending}
                          onClick={() => handleDeletePhoto(photo.id)}
                        >
                          Usuń
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <CarPhotoUpload carId={car.id} />

      <div className="d-flex gap-2 mt-4">
        <Link className="btn btn-primary" to={`/cars/${car.id}/edit`}>
          Edytuj
        </Link>
        <Link className="btn btn-secondary" to="/cars">
          Wróć do listy
        </Link>
      </div>
    </section>
  );
}