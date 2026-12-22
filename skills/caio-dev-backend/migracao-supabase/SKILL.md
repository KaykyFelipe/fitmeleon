---
name: migracao-supabase
description: Cria tabelas e alterações no banco Supabase do FitMeleon por migração versionada, com RLS. Use para qualquer mudança de banco.
---
# Migração Supabase

1. Confira no mapa de dados do @Rafael que cada coluna nova está aprovada (finalidade e base legal).
2. Crie a migração (nunca edite o banco à mão):
   ```bash
   supabase migration new <descricao>
   ```
3. Modelo de tabela com RLS:
   ```sql
   create table public.workouts (
     id uuid primary key default gen_random_uuid(),
     user_id uuid not null references auth.users(id) on delete cascade,
     modality text not null check (modality in ('home','run','crossfit','gym','diet')),
     data jsonb not null,
     created_at timestamptz not null default now()
   );
   alter table public.workouts enable row level security;
   create policy "dono lê"     on public.workouts for select using (auth.uid() = user_id);
   create policy "dono cria"   on public.workouts for insert with check (auth.uid() = user_id);
   create policy "dono altera" on public.workouts for update using (auth.uid() = user_id);
   create policy "dono apaga"  on public.workouts for delete using (auth.uid() = user_id);
   ```
   - Toda tabela com dado de usuário: `on delete cascade` + RLS + políticas.
   - Dados de saúde em tabelas próprias, separados do perfil.
4. Teste local: `supabase db reset`. Confirme que um usuário NÃO lê os dados de outro.
5. Abra o PR com a migração. Marque @Rafael e @Bia.
6. Nunca use a `service_role key` no app nem a coloque no repositório.
