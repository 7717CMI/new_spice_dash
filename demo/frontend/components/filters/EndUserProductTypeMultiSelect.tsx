'use client'

import { useState, useMemo, useEffect, useRef } from 'react'
import { useDashboardStore } from '@/lib/store'
import { productTypeStructure } from '@/lib/product-type-structure'
import { Check, ChevronDown, X } from 'lucide-react'

export function EndUserProductTypeMultiSelect() {
  const { filters, updateFilters } = useDashboardStore()
  const [isOpen, setIsOpen] = useState(false)
  const [searchTerm, setSearchTerm] = useState('')
  const [expandedCategories, setExpandedCategories] = useState<Set<string>>(new Set())
  const dropdownRef = useRef<HTMLDivElement>(null)

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false)
      }
    }

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside)
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [isOpen])

  // Get structure for current channel
  const channelStructure = useMemo(() => {
    const structure = productTypeStructure[filters.channelType]
    return structure && typeof structure === 'object' ? structure : {}
  }, [filters.channelType])

  // Flatten all products with their full paths for search
  const allProducts = useMemo(() => {
    const products: Array<{
      path: string
      product: string
      category: string
      subcategory: string
      productType: string
    }> = []

    Object.entries(channelStructure).forEach(([category, subcategories]) => {
      if (!subcategories || typeof subcategories !== 'object') return
      
      Object.entries(subcategories).forEach(([subcategory, productTypes]) => {
        // Handle case where subcategory directly contains an array
        if (Array.isArray(productTypes)) {
          productTypes.forEach((product) => {
            if (typeof product === 'string') {
              products.push({
                path: `${category} > ${subcategory} > ${product}`,
                product,
                category,
                subcategory,
                productType: subcategory, // Use subcategory as productType when direct array
              })
            }
          })
          return
        }
        
        // Handle case where subcategory contains nested productTypes object
        if (!productTypes || typeof productTypes !== 'object') return
        
        Object.entries(productTypes).forEach(([productType, productList]) => {
          if (!Array.isArray(productList)) return
          
          productList.forEach((product) => {
            if (typeof product === 'string') {
              products.push({
                path: `${category} > ${subcategory} > ${productType} > ${product}`,
                product,
                category,
                subcategory,
                productType,
              })
            }
          })
        })
      })
    })

    return products
  }, [channelStructure])

  // Filter products based on search
  const filteredProducts = useMemo(() => {
    if (!searchTerm) return allProducts

    const search = searchTerm.toLowerCase()
    return allProducts.filter((p) =>
      p.product.toLowerCase().includes(search) ||
      p.category.toLowerCase().includes(search) ||
      p.subcategory.toLowerCase().includes(search) ||
      p.productType.toLowerCase().includes(search)
    )
  }, [allProducts, searchTerm])

  // Group filtered products by category > subcategory > productType
  const groupedProducts = useMemo(() => {
    const grouped: Record<string, Record<string, Record<string, string[]>>> = {}

    filteredProducts.forEach(({ category, subcategory, productType, product }) => {
      if (!grouped[category]) grouped[category] = {}
      if (!grouped[category][subcategory]) grouped[category][subcategory] = {}
      if (!grouped[category][subcategory][productType]) {
        grouped[category][subcategory][productType] = []
      }
      if (!grouped[category][subcategory][productType].includes(product)) {
        grouped[category][subcategory][productType].push(product)
      }
    })

    return grouped
  }, [filteredProducts])

  const handleToggle = (product: string) => {
    const current = filters.endUserProductType
    const updated = current.includes(product)
      ? current.filter((p) => p !== product)
      : [...current, product]

    updateFilters({ endUserProductType: updated })
  }

  const handleSelectAll = () => {
    updateFilters({ endUserProductType: allProducts.map((p) => p.product) })
  }

  const handleClearAll = () => {
    updateFilters({ endUserProductType: [] })
  }

  const toggleCategory = (categoryKey: string) => {
    const newExpanded = new Set(expandedCategories)
    if (newExpanded.has(categoryKey)) {
      newExpanded.delete(categoryKey)
    } else {
      newExpanded.add(categoryKey)
    }
    setExpandedCategories(newExpanded)
  }

  const selectedCount = filters.endUserProductType.length

  return (
    <div className="relative" ref={dropdownRef}>
      <label className="block text-xs font-medium text-gray-600 uppercase mb-1">
        End User Product Type
      </label>

      {/* Dropdown Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-full px-3 py-2 text-left bg-white border border-gray-300 rounded-md shadow-sm hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500 flex items-center justify-between text-sm"
      >
        <span className="text-gray-900">
          {selectedCount === 0
            ? 'Select product types...'
            : `${selectedCount} selected`}
        </span>
        <ChevronDown
          className={`h-4 w-4 transition-transform ${isOpen ? 'rotate-180' : ''}`}
        />
      </button>

      {/* Dropdown Panel */}
      {isOpen && (
        <div className="absolute z-50 w-full mt-1 bg-white border border-gray-300 rounded-md shadow-lg max-h-96 overflow-hidden">
          {/* Search */}
          <div className="p-3 border-b">
            <input
              type="text"
              placeholder="Search products..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full px-3 py-2 text-gray-900 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 placeholder:text-gray-500"
            />
          </div>

          {/* Actions */}
          <div className="px-3 py-2 bg-gray-50 border-b flex gap-2">
            <button
              onClick={handleSelectAll}
              className="px-3 py-1 text-xs bg-blue-100 text-blue-700 rounded hover:bg-blue-200"
            >
              Select All
            </button>
            <button
              onClick={handleClearAll}
              className="px-3 py-1 text-xs bg-gray-100 text-gray-700 rounded hover:bg-gray-200"
            >
              Clear All
            </button>
          </div>

          {/* Product List */}
          <div className="overflow-y-auto max-h-64">
            {Object.keys(groupedProducts).length === 0 ? (
              <div className="px-3 py-4 text-sm text-gray-500 text-center">
                No products found
              </div>
            ) : (
              Object.entries(groupedProducts).map(([category, subcategories]) => {
                const categoryKey = `${filters.channelType}::${category}`
                const isCategoryExpanded = expandedCategories.has(categoryKey)

                return (
                  <div key={category} className="border-b last:border-b-0">
                    {/* Category Header */}
                    <button
                      onClick={() => toggleCategory(categoryKey)}
                      className="w-full flex items-center px-3 py-2 bg-gray-50 hover:bg-gray-100 text-left"
                    >
                      <ChevronDown
                        className={`h-4 w-4 mr-2 transition-transform ${
                          isCategoryExpanded ? 'rotate-0' : '-rotate-90'
                        }`}
                      />
                      <span className="text-sm font-semibold text-gray-800">
                        {category}
                      </span>
                    </button>

                    {/* Subcategories */}
                    {isCategoryExpanded &&
                      Object.entries(subcategories).map(
                        ([subcategory, productTypes]) => {
                          const subcategoryKey = `${categoryKey}::${subcategory}`
                          const isSubcategoryExpanded = expandedCategories.has(
                            subcategoryKey
                          )

                          return (
                            <div key={subcategory} className="bg-white">
                              {/* Subcategory Header */}
                              <button
                                onClick={() => toggleCategory(subcategoryKey)}
                                className="w-full flex items-center px-6 py-1.5 hover:bg-blue-50 text-left"
                              >
                                <ChevronDown
                                  className={`h-3.5 w-3.5 mr-2 transition-transform ${
                                    isSubcategoryExpanded
                                      ? 'rotate-0'
                                      : '-rotate-90'
                                  }`}
                                />
                                <span className="text-xs font-medium text-gray-700">
                                  {subcategory}
                                </span>
                              </button>

                              {/* Product Types */}
                              {isSubcategoryExpanded &&
                                Object.entries(productTypes).map(
                                  ([productType, products]) => {
                                    const productTypeKey = `${subcategoryKey}::${productType}`
                                    const isProductTypeExpanded =
                                      expandedCategories.has(productTypeKey)

                                    return (
                                      <div key={productType}>
                                        {/* Product Type Header */}
                                        <button
                                          onClick={() =>
                                            toggleCategory(productTypeKey)
                                          }
                                          className="w-full flex items-center px-9 py-1 hover:bg-blue-50 text-left"
                                        >
                                          <ChevronDown
                                            className={`h-3 w-3 mr-2 transition-transform ${
                                              isProductTypeExpanded
                                                ? 'rotate-0'
                                                : '-rotate-90'
                                            }`}
                                          />
                                          <span className="text-xs text-gray-600">
                                            {productType}
                                          </span>
                                        </button>

                                        {/* Products */}
                                        {isProductTypeExpanded &&
                                          products.map((product) => (
                                            <label
                                              key={product}
                                              className="flex items-center px-12 py-1.5 hover:bg-blue-50 cursor-pointer"
                                            >
                                              <input
                                                type="checkbox"
                                                checked={filters.endUserProductType.includes(
                                                  product
                                                )}
                                                onChange={() =>
                                                  handleToggle(product)
                                                }
                                                className="mr-2 h-3.5 w-3.5 text-blue-600 rounded border-gray-300 focus:ring-blue-500"
                                              />
                                              <span className="text-xs text-gray-700">
                                                {product}
                                              </span>
                                              {filters.endUserProductType.includes(
                                                product
                                              ) && (
                                                <Check className="ml-auto h-3.5 w-3.5 text-blue-600" />
                                              )}
                                            </label>
                                          ))}
                                      </div>
                                    )
                                  }
                                )}
                            </div>
                          )
                        }
                      )}
                  </div>
                )
              })
            )}
          </div>
        </div>
      )}

      {/* Selected Products Display */}
      {selectedCount > 0 && (
        <div className="mt-2 flex flex-wrap gap-1">
          {filters.endUserProductType.slice(0, 3).map((product) => (
            <span
              key={product}
              className="inline-flex items-center px-2 py-0.5 text-xs bg-blue-100 text-blue-800 rounded border border-blue-200"
            >
              {product}
              <button
                onClick={() => handleToggle(product)}
                className="ml-1 hover:text-blue-900"
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          ))}
          {selectedCount > 3 && (
            <span className="inline-flex items-center px-2 py-0.5 text-xs bg-blue-100 text-blue-800 rounded border border-blue-200">
              +{selectedCount - 3} more
            </span>
          )}
        </div>
      )}
    </div>
  )
}

