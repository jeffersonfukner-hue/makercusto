-- Ajustes de segurança da conferência (aviso do Supabase, 05/12/2026): funções de gatilho fora da API e search_path fixo.
revoke all on function public.pedido_registra_recebimento() from public, anon, authenticated;
revoke all on function public.extrato_solta_vinculo() from public, anon, authenticated;
alter function public.hoje_br() set search_path = public;
alter function public.extrato_linha_revisao() set search_path = public;
