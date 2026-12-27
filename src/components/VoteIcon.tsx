import FavoriteBorderRoundedIcon from "@mui/icons-material/FavoriteBorderRounded";
import FavoriteRoundedIcon from "@mui/icons-material/FavoriteRounded";
import HeartBrokenRoundedIcon from "@mui/icons-material/HeartBrokenRounded";
import LocalFireDepartmentRoundedIcon from "@mui/icons-material/LocalFireDepartmentRounded";
import VisibilityRoundedIcon from "@mui/icons-material/VisibilityRounded";

const ICONS = [FavoriteBorderRoundedIcon, VisibilityRoundedIcon, FavoriteRoundedIcon, LocalFireDepartmentRoundedIcon];

/** Cada força de voto tem um ícone e uma cor: olho amarelo, coração rosa, chama laranja; coração partido para "não quero". */
export default function VoteIcon({ weight }: { weight: number }) {
  const Icon = weight < 0 ? HeartBrokenRoundedIcon : (ICONS[weight] ?? ICONS[0]);
  return <span key={weight} className="vicon" data-w={weight} aria-hidden><Icon /></span>;
}
