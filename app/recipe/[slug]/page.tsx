import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import RecipeContent from './recipe-content'
import { getRecipe } from '@/lib/getRecipe'
import { recipes, recipeSlug } from '@/lib/recipes'



const BASE = 'https://eatsbyteksrecipes.com'
type Props = { params: Promise<{ slug: string }> }

export async function generateStaticParams() {
  return recipes.map((r) => ({ slug: recipeSlug(r) }))
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const recipe = await getRecipe(slug)
  if (!recipe) return { title: 'Recipe not found' }
  const url = `${BASE}/recipe/${slug}`
  return {
    title: `${recipe.title} Recipe`,
    description: recipe.description,
    alternates: { canonical: url },
    openGraph: { title: recipe.title, description: recipe.description, url, images: [recipe.image] },
  }
}

const toIso = (t: string) => {
  const h = /(\d+(?:\.\d+)?)\s*h/i.exec(t)
  const m = /(\d+)\s*m/i.exec(t)
  const mins = (h ? parseFloat(h[1]) * 60 : 0) + (m ? parseInt(m[1], 10) : 0) || parseInt(t, 10) || 30
  return `PT${Math.round(mins)}M`
}

export default async function RecipePage({ params }: Props) {
  const { slug } = await params
  const recipe = await getRecipe(slug)
  if (!recipe) notFound()

  const bag = recipe as unknown as Record<string, unknown>
  const steps = (['steps', 'method', 'instructions', 'directions']
    .map((k) => bag[k]).find((v) => Array.isArray(v) && v.length) ?? []) as unknown[]

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Recipe',
    name: recipe.title,
    description: recipe.description,
    image: [recipe.image],
    recipeCategory: recipe.category,
    totalTime: toIso(String(recipe.time ?? '')),
    recipeYield: String(bag.servings ?? bag.serves ?? 4),
    recipeIngredient: recipe.ingredients,
    recipeInstructions: steps.map((s) => ({ '@type': 'HowToStep', text: String(s) })),
    url: `${BASE}/recipe/${slug}`,
  }

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }}
      />
      <RecipeContent initial={recipe} />
    </>
  )
}