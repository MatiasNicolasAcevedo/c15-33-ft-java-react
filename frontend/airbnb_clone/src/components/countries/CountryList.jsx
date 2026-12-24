import { SelectField } from '../shared/SelectField'
import { countryOptions } from './countryNames'

export const CountriesSelect = (props) => <SelectField label="País" options={countryOptions(props.value)} {...props} />
