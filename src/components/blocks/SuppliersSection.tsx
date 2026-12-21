/**
 * Block "Προμηθευτές": τα λογότυπα των συνεργατών σε πλέγμα, σε λευκά
 * πλακίδια (ώστε κάθε λογότυπο να φαίνεται σωστά και σε σκούρο φόντο).
 * Όσοι έχουν website είναι σύνδεσμοι, που ανοίγουν σε νέα καρτέλα.
 */
import Image from 'next/image'
import React from 'react'

import { Section } from '@/components/ui'
import { listSuppliers, type SupplierItem } from '@/lib/get-content'
import type { SuppliersBlock } from '@/payload-types'

function Logo({ supplier }: { supplier: SupplierItem }) {
  return supplier.logo ? (
    <Image
      src={supplier.logo.url}
      width={supplier.logo.width}
      height={supplier.logo.height}
      // Το όνομα του προμηθευτή είναι το νόημα του λογότυπου.
      alt={supplier.name}
      sizes="12rem"
      className="max-h-14 w-auto max-w-full object-contain"
    />
  ) : (
    <span className="text-lg font-semibold text-night">{supplier.name}</span>
  )
}

const tile =
  'flex h-28 items-center justify-center rounded-card border border-rule bg-white p-5 text-night'

export async function SuppliersSection({
  block,
  ruled,
}: {
  block: SuppliersBlock
  ruled: boolean
}) {
  const suppliers = await listSuppliers()
  if (suppliers.length === 0) return null

  return (
    <Section
      title={block.title || undefined}
      intro={block.intro || undefined}
      tone={block.tone}
      ruled={ruled}
    >
      <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
        {suppliers.map((supplier) => (
          <li key={supplier.id}>
            {supplier.website ? (
              <a
                href={supplier.website}
                target="_blank"
                rel="noopener noreferrer"
                className={`${tile} transition-[border-color] duration-150 ease-precise hover:border-pipe`}
              >
                <Logo supplier={supplier} />
                <span className="sr-only"> (ανοίγει σε νέα καρτέλα)</span>
              </a>
            ) : (
              <div className={tile}>
                <Logo supplier={supplier} />
              </div>
            )}
          </li>
        ))}
      </ul>
    </Section>
  )
}
