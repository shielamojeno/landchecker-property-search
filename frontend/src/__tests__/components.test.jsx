import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { DEFAULT_FILTERS } from '../App';
import PropertyCard from '../components/PropertyCard';
import SearchFilters from '../components/SearchFilters';
import * as format from '../utils/format';
import { makeProperty } from './helpers';

describe('PropertyCard', () => {
  it('shows price, address, features and status', () => {
    render(<PropertyCard property={makeProperty(1, { price: 850000, status: 'under_offer' })} isWatched={false} onToggleWatch={() => {}} />);

    expect(screen.getByTestId('price')).toHaveTextContent('$850,000');
    expect(screen.getByText(/1 Example St, Richmond VIC 3121/)).toBeInTheDocument();
    expect(screen.getByText('3 bed')).toBeInTheDocument();
    expect(screen.getByText('Under offer')).toBeInTheDocument();
  });

  it('calls onToggleWatch with the property and reflects watched state', async () => {
    const onToggle = jest.fn();
    const property = makeProperty(7);
    const { rerender } = render(<PropertyCard property={property} isWatched={false} onToggleWatch={onToggle} />);

    const button = screen.getByRole('button', { name: /save property 7/i });
    expect(button).toHaveAttribute('aria-pressed', 'false');
    await userEvent.click(button);
    expect(onToggle).toHaveBeenCalledWith(property);

    rerender(<PropertyCard property={property} isWatched onToggleWatch={onToggle} />);
    expect(screen.getByRole('button', { name: /remove property 7/i })).toHaveAttribute('aria-pressed', 'true');
  });

  it('is memoised: a parent re-render with identical props does not re-render the card', () => {
    const spy = jest.spyOn(format, 'formatPrice'); // called once per card render
    const property = makeProperty(1);
    const onToggle = () => {};
    const { rerender } = render(<PropertyCard property={property} isWatched={false} onToggleWatch={onToggle} />);
    rerender(<PropertyCard property={property} isWatched={false} onToggleWatch={onToggle} />);
    expect(spy).toHaveBeenCalledTimes(1);

    rerender(<PropertyCard property={property} isWatched onToggleWatch={onToggle} />);
    expect(spy).toHaveBeenCalledTimes(2);
    spy.mockRestore();
  });
});

describe('SearchFilters', () => {
  const setup = (overrides = {}) => {
    const onChange = jest.fn();
    const onReset = jest.fn();
    render(<SearchFilters filters={{ ...DEFAULT_FILTERS, ...overrides }} onChange={onChange} onReset={onReset} />);
    return { onChange, onReset };
  };

  it('reports price, bedroom and sort changes', async () => {
    const { onChange } = setup();

    await userEvent.selectOptions(screen.getByLabelText('Min price'), '500000');
    expect(onChange).toHaveBeenLastCalledWith({ minPrice: '500000' });

    await userEvent.selectOptions(screen.getByLabelText('Bedrooms'), '3');
    expect(onChange).toHaveBeenLastCalledWith({ bedrooms: '3' });

    await userEvent.selectOptions(screen.getByLabelText('Sort'), 'price_desc');
    expect(onChange).toHaveBeenLastCalledWith({ sort: 'price_desc' });
  });

  it('toggles property types on and off', async () => {
    const { onChange } = setup({ propertyTypes: ['unit'] });

    await userEvent.click(screen.getByRole('button', { name: 'House' }));
    expect(onChange).toHaveBeenLastCalledWith({ propertyTypes: ['unit', 'house'] });

    await userEvent.click(screen.getByRole('button', { name: 'Unit' }));
    expect(onChange).toHaveBeenLastCalledWith({ propertyTypes: [] });
  });

  it('warns when min price exceeds max price', () => {
    setup({ minPrice: '2000000', maxPrice: '500000' });
    expect(screen.getByRole('alert')).toHaveTextContent('Min price must be less than max price');
  });

  it('clears filters', async () => {
    const { onReset } = setup();
    await userEvent.click(screen.getByRole('button', { name: /clear filters/i }));
    expect(onReset).toHaveBeenCalled();
  });
});
