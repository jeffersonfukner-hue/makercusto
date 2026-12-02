-- Conta fixa que, caindo em fim de semana ou feriado nacional, vence no próximo dia útil (ex.: DAS do MEI, dia 20). Pedido do dono em 01/12/2026.
alter table public.contas_fixas add column if not exists dia_util boolean not null default false;
