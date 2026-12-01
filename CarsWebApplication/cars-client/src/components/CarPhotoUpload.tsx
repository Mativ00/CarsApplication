import { useState, type ChangeEvent, type SyntheticEvent } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { uploadCarPhoto } from '../services/carService';
import { queryKeys } from '../queries/queryKeys';

interface Props {
  carId: string;
}

export default function CarPhotoUpload({ carId }: Props) {
  const queryClient = useQueryClient();
  const [file, setFile] = useState<File | null>(null);

  const uploadMutation = useMutation({
    mutationFn: (selectedFile: File) => uploadCarPhoto(carId, selectedFile),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: queryKeys.car(carId),
      });
      setFile(null);
    },
  });

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const selectedFile = event.target.files?.[0] ?? null;
    setFile(selectedFile);
  }

  function handleSubmit(event: SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!file) {
      return;
    }
    uploadMutation.mutate(file);
  }

  return (
    <form className="card p-3 mt-3" onSubmit={handleSubmit}>
      <h2 className="h5">Dodaj zdjęcie</h2>
      <input
        className="form-control"
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={handleFileChange}
      />
      <button
        className="btn btn-primary mt-3"
        disabled={!file || uploadMutation.isPending}
      >
        {uploadMutation.isPending ? 'Wysyłanie...' : 'Wyślij zdjęcie'}
      </button>
      {uploadMutation.isError && (
        <p className="text-danger mt-2">Nie udało się wysłać zdjęcia.</p>
      )}
    </form>
  );
}