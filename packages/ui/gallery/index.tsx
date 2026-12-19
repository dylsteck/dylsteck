import React, { useState } from 'react'
import type { Collection } from '@dylsteck/content/model'
import { GalleryItem as GalleryItemType, GalleryItemType as Type } from '@dylsteck/content/media'

interface GalleryItemProps {
  item: GalleryItemType
}

const GalleryItem: React.FC<GalleryItemProps> = ({ item }) => {
  return (
    <a href={item.url} target="_blank" rel="noopener noreferrer">
      <div className="relative w-full aspect-video rounded-lg overflow-hidden shadow-lg cursor-pointer hover:scale-105 transition-transform">
        <img
          loading="lazy"
          decoding="async"
          src={item.imageUrl}
          alt={item.title}
          className="w-full h-full object-cover rounded-lg"
        />
        <div className="absolute inset-0 bg-gradient-to-br from-white/20 via-transparent to-black/20" />
      </div>
      <p className="text-black/80 text-center pt-2 text-lg font-medium">{item.title}</p>
    </a>
  )
}

const Filters = ({
  filter,
  handlePress,
  availableFilters,
}: {
  filter: Type | 'all' | null
  handlePress: (value: Type | 'all') => void
  availableFilters: Type[]
}) => {
  const renderFilter = (filterType: Type | 'all', isLast: boolean) => {
    const displayName = filterType.toLowerCase()
    const isActive = filter === filterType || (filterType === 'all' && filter === null)
    return (
      <React.Fragment key={filterType}>
        <p
          className={`cursor-pointer ${isActive ? 'font-semibold' : ''}`}
          onClick={() => handlePress(filterType)}
        >
          {displayName}
        </p>
        {!isLast && <p>/</p>}
      </React.Fragment>
    )
  }

  return (
    <div className="flex flex-row gap-2 items-center">
      {['all', ...availableFilters].map((filterType, index) =>
        renderFilter(filterType as Type | 'all', index === availableFilters.length),
      )}
    </div>
  )
}

const Gallery = ({ item }: { item?: Collection }) => {
  const [filter, setFilter] = useState<Type | null>(null)
  if (!item) return <p>Choose a gallery</p>
  const availableFilters = Array.from(new Set(item.items.map((i) => i.type))).sort()
  const handleFilterPress = (type: Type | 'all') => setFilter(type === 'all' ? null : type)
  return (
    <>
      <p className="text-3xl font-semibold">{item.title}</p>
      <p className="text-lg text-gray-700">{item.description}</p>
      <Filters
        filter={filter === null ? 'all' : filter}
        handlePress={handleFilterPress}
        availableFilters={availableFilters}
      />
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-10 pt-4 w-full">
        {item.items
          .filter((i) => !filter || i.type === filter)
          .map((item, index) => (
            <GalleryItem key={index} item={item} />
          ))}
      </div>
    </>
  )
}

export default Gallery
