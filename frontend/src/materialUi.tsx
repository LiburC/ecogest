import type { Material } from './api';

export const coloresMaterial = [
  'from-emerald-400 to-teal-500',
  'from-sky-400 to-indigo-500',
  'from-amber-300 to-orange-400',
  'from-lime-400 to-green-500',
  'from-pink-400 to-rose-500',
  'from-violet-400 to-purple-500',
];

export function iconoMaterial(nombre: string) {
  const inicial = nombre.trim().charAt(0).toUpperCase();
  return inicial || 'M';
}

type Props = {
  material: Pick<Material, 'nombre' | 'imagen'>;
  indice?: number;
  className?: string;
};

export function ImagenMaterial({ material, indice = 0, className = '' }: Props) {
  if (material.imagen) {
    return (
      <img
        src={material.imagen}
        alt={material.nombre}
        className={`object-cover ${className}`}
      />
    );
  }
  return (
    <div
      className={`flex items-center justify-center bg-linear-to-br ${
        coloresMaterial[Math.max(indice, 0) % coloresMaterial.length]
      } ${className}`}
    >
      <span className="text-6xl drop-shadow">{iconoMaterial(material.nombre)}</span>
    </div>
  );
}