import { countries } from 'countries-list'
import { SelectField } from '../shared/SelectField'

const countryList = Object.values(countries)
    .map(({ name }) => ({ name, value: name }))
    .sort((a, b) => (a.name < b.name ? -1 : 1))

export const CountriesSelect = (props) => <SelectField label="País" options={countryList} {...props} />
