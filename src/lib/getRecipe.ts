import { recipeSlug, recipes } from '@/lib/recipes'
import type { Recipe } from '@/lib/recipes'
import { getSupabase } from '@/lib/supabase'
import { flatIngredients, parseIngredients, parseSteps } from '@/lib/cleanRecipe'
import { cacheLife } from 'next/cache'

export async function getRecipe(raw: string): Promise<Recipe | null> {
  'use cache'
  cacheLife('hours')

  const local =
    recipes.find((r: Recipe) => recipeSlug(r) === raw) ??
    recipes.find((r: Recipe) => String(r.id) === raw)
  if (local) return local

  const { data, error } = await getSupabase()
    .from('recipes')
    .select('*')
    .eq('slug', raw)
    .eq('published', true)
    .maybeSingle()
  if (error || !data) return null

  const lines = (data.ingredients ?? []).map((i: string | { name: string; amount?: number | string; unit?: string }) =>
    typeof i === 'string' ? i : [i.amount, i.unit, i.name].filter(Boolean).join(' '),
  )
  const { groups } = parseIngredients(lines, data.title)

  return {
    ...data,
    image: data.image_url,
    ingredients: flatIngredients(groups),
    ingredientGroups: groups,
    steps: parseSteps(data.steps),
  } as Recipe
}