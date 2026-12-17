import iconePhoto from '../assets/icone-photo.svg';

// Photo d'un plat, ou un emplacement neutre tant que le gérant n'en a pas ajouté.
export default function PhotoPlat({ plat, className = '' }) {
  if (plat?.photo_url) {
    return <img src={plat.photo_url} alt="" className={`photo ${className}`} />;
  }
  return (
    <div className={`photo photo-vide ${className}`} aria-hidden="true">
      <img src={iconePhoto} alt="" width="22" height="18" />
    </div>
  );
}
