/**
 * Marca da Bíblia Verbo (docs/Bíblia Verbo - logo). Escolhe a versão pela cor do
 * fundo: colorida no tema claro, "fundo escuro" dentro de .dark, branca sobre
 * a cor da marca ou foto. Os SVGs já têm o texto em curvas.
 */
import marca from "../assets/brand/verbo-marca.svg";
import marcaEscuro from "../assets/brand/verbo-marca-fundo-escuro.svg";
import marcaBranco from "../assets/brand/verbo-marca-branco.svg";
import horizontal from "../assets/brand/verbo-horizontal.svg";
import horizontalEscuro from "../assets/brand/verbo-horizontal-fundo-escuro.svg";
import horizontalBranco from "../assets/brand/verbo-horizontal-branco.svg";

export const LOGO = { marca, marcaEscuro, marcaBranco, horizontal, horizontalEscuro, horizontalBranco };

export function Logo({
  variant = "horizontal",
  tone = "auto",
  className = "",
  alt = "Bíblia Verbo",
}: {
  /** horizontal = marca + nome; mark = só o V com o ponto. */
  variant?: "horizontal" | "mark";
  /** auto = segue o tema (.dark); white = sempre branca. */
  tone?: "auto" | "white";
  className?: string;
  alt?: string;
}) {
  const h = variant === "horizontal";
  if (tone === "white") return <img src={h ? horizontalBranco : marcaBranco} alt={alt} className={className} />;
  return (
    <>
      <img src={h ? horizontal : marca} alt={alt} className={`dark:hidden ${className}`} />
      <img src={h ? horizontalEscuro : marcaEscuro} alt={alt} className={`hidden dark:block ${className}`} />
    </>
  );
}
