import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import CarCard from '../components/carCard';
import { deleteCar, getCars } from '../services/carService';
import { useCarUiStore } from '../store/useCarUiStore';
import { useAuthStore } from '../store/useAuthStore';
import { queryKeys } from '../queries/queryKeys';

export default function CarsPage() {
  const queryClient = useQueryClient();

  const {
    data: cars = [],
    isPending,
    isError,
    error,
  } = useQuery({
    queryKey: queryKeys.cars,
    queryFn: ({ signal }) => getCars(signal),
  });

  const user = useAuthStore((state) => state.user);

  const searchTerm = useCarUiStore((state) => state.searchTerm);
  const setSearchTerm = useCarUiStore((state) => state.setSearchTerm);
  const showFavoritesOnly = useCarUiStore((state) => state.showFavoritesOnly);
  const setShowFavoritesOnly = useCarUiStore((state) => state.setShowFavoritesOnly);
  const favoriteCarIdsByUser = useCarUiStore((state) => state.favoriteCarIdsByUser);
  const removeFavorite = useCarUiStore((state) => state.removeFavorite);

  const favoriteCarIds = user ? (favoriteCarIdsByUser[user.id] ?? []) : [];

  const deleteMutation = useMutation({
    mutationFn: deleteCar,
    onSuccess: (_data, deletedCarId) => {
      if (user) {
        removeFavorite(user.id, deletedCarId);
      }
      queryClient.invalidateQueries({
        queryKey: queryKeys.cars,
      });
    },
  });

  const normalizedSearch = searchTerm.trim().toLowerCase();

  const visibleCars = cars.filter((car) => {
    const matchesSearch =
      car.brand.toLowerCase().includes(normalizedSearch) ||
      car.model.toLowerCase().includes(normalizedSearch);
    const matchesFavorite = !showFavoritesOnly || favoriteCarIds.includes(car.id);
    return matchesSearch && matchesFavorite;
  });

  function handleDelete(id: string) {
    const confirmed = window.confirm('Czy na pewno chcesz usunąć ten samochód?');
    if (!confirmed) {
      return;
    }
    deleteMutation.mutate(id);
  }

  if (isPending) {
    return <p>Ładowanie samochodów...</p>;
  }

  if (isError) {
    return (
      <section>
        <h1>Samochody</h1>
        <p className="error-message">{error.message}</p>
      </section>
    );
  }

  return (
    <section>
      <h1>Samochody</h1>

      {deleteMutation.isError && (
        <p className="error-message">{deleteMutation.error.message}</p>
      )}

      <div className="cars-toolbar">
        <input
          type="search"
          placeholder="Szukaj po marce lub modelu..."
          value={searchTerm}
          onChange={(event) => setSearchTerm(event.target.value)}
        />
        <label className="favorite-filter">
          <input
            type="checkbox"
            checked={showFavoritesOnly}
            onChange={(event) => setShowFavoritesOnly(event.target.checked)}
          />
          Tylko ulubione
        </label>
      </div>

      <p>
        Wyświetlono: {visibleCars.length} z {cars.length}
      </p>

      {visibleCars.length === 0 ? (
        <p>Brak samochodów spełniających kryteria.</p>
      ) : (
        <div className="cars-grid">
          {visibleCars.map((car) => (
            <CarCard key={car.id} car={car} onDelete={handleDelete} />
          ))}
        </div>
      )}
    </section>
  );
}