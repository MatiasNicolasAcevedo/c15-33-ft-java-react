import { countries } from 'countries-list'
import { SelectField } from '../shared/SelectField'

const countryList = Object.values(countries)
    .map(({ name }) => ({ name, value: name }))
    .sort((a, b) => (a.name < b.name ? -1 : 1))

/** Un valor guardado que no está en la lista se agrega: si no, la lista se vería vacía. */
const optionsWith = (value) => !value || countryList.some((option) => option.value === value)
    ? countryList
    : [{ name: value, value }, ...countryList]

export const CountriesSelect = (props) => <SelectField label="País" options={optionsWith(props.value)} {...props} />
