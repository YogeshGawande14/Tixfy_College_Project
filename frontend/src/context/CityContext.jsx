import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { CityAPI } from '../api';
import { TixifyLocation } from '../utils/storage';

const CityContext = createContext(null);

export function CityProvider({ children }) {
  const [cities, setCities] = useState([]);
  const [selectedCity, setSelectedCity] = useState(() => TixifyLocation.get());
  const [loadingCities, setLoadingCities] = useState(true);

  const refreshCities = useCallback(async () => {
    setLoadingCities(true);
    try {
      const list = await CityAPI.getAll();
      setCities(Array.isArray(list) ? list : []);
    } catch {
      setCities([]);
    } finally {
      setLoadingCities(false);
    }
  }, []);

  useEffect(() => {
    refreshCities();
  }, [refreshCities]);

  const selectCity = useCallback((city) => {
    if (city?.id) {
      const normalized = { id: city.id, name: city.name, state: city.state || '' };
      TixifyLocation.set(normalized);
      setSelectedCity(normalized);
    } else {
      TixifyLocation.clear();
      setSelectedCity(null);
    }
  }, []);

  return (
    <CityContext.Provider
      value={{
        cities,
        selectedCity,
        selectCity,
        loadingCities,
        refreshCities,
      }}
    >
      {children}
    </CityContext.Provider>
  );
}

export function useCity() {
  const ctx = useContext(CityContext);
  if (!ctx) {
    throw new Error('useCity must be used within a CityProvider');
  }
  return ctx;
}
