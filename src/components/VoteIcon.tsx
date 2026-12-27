import FavoriteBorderRoundedIcon from "@mui/icons-material/FavoriteBorderRounded";
import FavoriteRoundedIcon from "@mui/icons-material/FavoriteRounded";
import LocalFireDepartmentRoundedIcon from "@mui/icons-material/LocalFireDepartmentRounded";
import VisibilityRoundedIcon from "@mui/icons-material/VisibilityRounded";

const ICONS = [FavoriteBorderRoundedIcon, VisibilityRoundedIcon, FavoriteRoundedIcon, LocalFireDepartmentRoundedIcon];

/** Cada força de voto tem um ícone e uma cor: olho amarelo, coração rosa, chama laranja. */
export default function VoteIcon({ weight }: { weight: number }) {
  const Icon = ICONS[weight] ?? ICONS[0];
  return <span key={weight} className="vicon" data-w={weight} aria-hidden><Icon /></span>;
}
