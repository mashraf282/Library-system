import { useState } from 'react'
import AsyncSelect from 'react-select/async'
import { API_ROOT, getErrorMessage, getRequestError, getResults, readResponse } from '../api'

const selectStyles = {
  control: (base) => ({
    ...base,
    minHeight: 40,
    backgroundColor: 'var(--bg-primary)',
    borderColor: 'color-mix(in srgb, var(--text), transparent 78%)',
    boxShadow: 'none',
  }),
  menu: (base) => ({ ...base, backgroundColor: 'var(--bg-secondary)' }),
  option: (base, state) => ({
    ...base,
    color: 'var(--text)',
    backgroundColor: state.isFocused ? 'var(--bg-primary)' : 'var(--bg-secondary)',
  }),
  singleValue: (base) => ({ ...base, color: 'var(--text)' }),
  input: (base) => ({ ...base, color: 'var(--text)' }),
  multiValue: (base) => ({ ...base, backgroundColor: 'var(--bg-primary)' }),
  multiValueLabel: (base) => ({ ...base, color: 'var(--text)' }),
}

export default function AsyncCatalogSelect({
  endpoint,
  value,
  onChange,
  isMulti = false,
  isClearable = false,
  placeholder,
}) {
  const [error, setError] = useState('')

  async function loadOptions(input) {
    setError('')
    const params = new URLSearchParams({ page_size: '100' })
    if (input.trim()) params.set('q', input.trim())
    try {
      const response = await fetch(`${API_ROOT}/${endpoint}?${params}`)
      const data = await readResponse(response)
      if (!response.ok) {
        throw new Error(getErrorMessage(data, `Could not load ${endpoint}.`))
      }
      return getResults(data).map((item) => ({
        value: String(item.id),
        label: item.name ?? item.title ?? String(item.id),
      }))
    } catch (loadError) {
      setError(getRequestError(loadError, `Could not load ${endpoint}.`))
      return []
    }
  }

  return (
    <>
      <AsyncSelect
        cacheOptions
        defaultOptions
        loadOptions={loadOptions}
        value={value}
        onChange={onChange}
        isMulti={isMulti}
        isClearable={isClearable}
        placeholder={placeholder}
        styles={selectStyles}
      />
      {error && <small role="alert">{error}</small>}
    </>
  )
}
