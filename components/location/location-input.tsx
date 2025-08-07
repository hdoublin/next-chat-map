'use client';

import React, { useState, useRef, useEffect } from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { getZipcodeFromCoordinates } from '@/lib/geocoding';
import { MapPin, Search } from 'lucide-react';

interface LocationInputProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  useAutocomplete?: boolean;
}

export const LocationInput: React.FC<LocationInputProps> = ({
  value,
  onChange,
  placeholder = "Enter your zipcode",
  disabled = false,
  useAutocomplete = false,
}) => {
  const [inputValue, setInputValue] = useState(value);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setInputValue(value);
  }, [value]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newValue = e.target.value;
    setInputValue(newValue);

    if (useAutocomplete && newValue.length >= 3) {
      // Mock autocomplete suggestions - in production, use Google Places API
      const mockSuggestions = [
        '10001 - New York, NY',
        '10002 - New York, NY',
        '10003 - New York, NY',
        '90210 - Beverly Hills, CA',
        '90211 - Beverly Hills, CA',
      ].filter(suggestion => 
        suggestion.toLowerCase().includes(newValue.toLowerCase())
      );
      
      setSuggestions(mockSuggestions);
      setShowSuggestions(mockSuggestions.length > 0);
    } else {
      setShowSuggestions(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (inputValue.trim()) {
      const zipcode = inputValue.split(' ')[0]; // Extract zipcode from suggestion
      onChange(zipcode);
      setShowSuggestions(false);
    }
  };

  const handleSuggestionClick = (suggestion: string) => {
    const zipcode = suggestion.split(' ')[0];
    setInputValue(zipcode);
    onChange(zipcode);
    setShowSuggestions(false);
  };

  const handleCurrentLocation = () => {
    if (disabled) return;
    
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        async (position) => {
          const { latitude, longitude } = position.coords;
          try {
            const zipcode = await getZipcodeFromCoordinates(latitude, longitude);
            if (zipcode) {
              setInputValue(zipcode);
              onChange(zipcode);
            } else {
              throw new Error('Could not determine zipcode from location');
            }
          } catch (error) {
            console.error('Error getting zipcode from location:', error);
            alert('Unable to determine your zipcode. Please enter it manually.');
          }
        },
        (error) => {
          console.error('Error getting location:', error);
          let errorMessage = 'Unable to get your location. ';
          
          switch (error.code) {
            case error.PERMISSION_DENIED:
              errorMessage += 'Location access was denied. Please enter a zipcode manually.';
              break;
            case error.POSITION_UNAVAILABLE:
              errorMessage += 'Location information is unavailable. Please enter a zipcode manually.';
              break;
            case error.TIMEOUT:
              errorMessage += 'Location request timed out. Please enter a zipcode manually.';
              break;
            default:
              errorMessage += 'Please enter a zipcode manually.';
              break;
          }
          
          alert(errorMessage);
        }
      );
    } else {
      alert('Geolocation is not supported by this browser.');
    }
  };

  return (
    <div className="relative">
      <form onSubmit={handleSubmit} className="flex gap-2">
        <div className="relative">
          <Input
            ref={inputRef}
            value={inputValue}
            onChange={handleInputChange}
            placeholder={placeholder}
            disabled={disabled}
            className="w-40 pr-8"
          />
          <Button
            type="submit"
            variant="ghost"
            size="sm"
            className="absolute right-0 top-0 h-full px-2"
            disabled={disabled || !inputValue.trim()}
          >
            <Search className="h-4 w-4 text-gray-400" />
          </Button>
        </div>
        
        {!disabled && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleCurrentLocation}
            title="Use current location"
          >
            <MapPin className="h-4 w-4" />
          </Button>
        )}
      </form>

      {/* Autocomplete Suggestions */}
      {showSuggestions && suggestions.length > 0 && (
        <div className="absolute top-full left-0 right-0 mt-1 bg-white border rounded-md shadow-lg z-50 max-h-48 overflow-y-auto">
          {suggestions.map((suggestion, index) => (
            <button
              key={index}
              type="button"
              className="w-full text-left px-3 py-2 hover:bg-gray-100 text-sm"
              onClick={() => handleSuggestionClick(suggestion)}
            >
              {suggestion}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};