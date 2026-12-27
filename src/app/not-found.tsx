import Link from "next/link";

export default function NotFound() {
  return (
    <div className="gate">
      <div className="empty">
        <h1>Nada por aqui</h1>
        <p>Este endereço não existe, ou o jogo não pode aparecer no site (DLC, trilha sonora, conteúdo adulto ou bloqueado pela admin).</p>
        <Link href="/" className="vote" data-on="true">Voltar ao início</Link>
      </div>
    </div>
  );
}
