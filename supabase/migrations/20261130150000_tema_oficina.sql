-- MakerCusto: tema Oficina (escuro), do visual aprovado em 30/11/2026. A conta passa a poder guardar esse tema.
alter table public.preferencias drop constraint if exists preferencias_tema_check;
alter table public.preferencias add constraint preferencias_tema_check check (tema in ('normal', 'neon', 'corporativo', 'suave', 'contraste', 'oficina'));
