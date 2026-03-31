import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { useState } from 'react';
import { useFonts, Inter_400Regular, Inter_600SemiBold } from '@expo-google-fonts/inter';
import { Bus, Brain as Train } from 'lucide-react-native';

type TransportMode = 'bus' | 'mrt';
type CommuterGroup = 'Adult' | 'Workfare' | 'Person with Disabilities' | 'Senior Citizen' | 'Student';
type MrtTiming = 'peak' | 'offPeak';

const FARE_DATA = {
  bus: {
    Adult: [
      { distance: 'Up to 3.2km', fare: '$1.19' },
      { distance: '3.3km - 4.2km', fare: '$1.29' },
      { distance: '4.3km - 5.2km', fare: '$1.40' },
      { distance: '5.3km - 6.2km', fare: '$1.50' },
      { distance: '6.3km - 7.2km', fare: '$1.59' },
      { distance: '7.3km - 8.2km', fare: '$1.66' },
      { distance: '8.3km - 9.2km', fare: '$1.73' },
      { distance: '9.3km - 10.2km', fare: '$1.77' },
      { distance: '10.3km - 11.2km', fare: '$1.81' },
      { distance: '11.3km - 12.2km', fare: '$1.85' },
      { distance: '12.3km - 13.2km', fare: '$1.89' },
      { distance: '13.3km - 14.2km', fare: '$1.93' },
      { distance: '14.3km - 15.2km', fare: '$1.98' },
      { distance: '15.3km - 16.2km', fare: '$2.02' },
      { distance: '16.3km - 17.2km', fare: '$2.06' },
      { distance: '17.3km - 18.2km', fare: '$2.10' },
      { distance: '18.3km - 19.2km', fare: '$2.14' },
      { distance: '19.3km - 20.2km', fare: '$2.17' },
      { distance: '20.3km - 21.2km', fare: '$2.20' },
      { distance: '21.3km - 22.2km', fare: '$2.23' },
      { distance: '22.3km - 23.2km', fare: '$2.26' },
      { distance: '23.3km - 24.2km', fare: '$2.28' },
      { distance: '24.3km - 25.2km', fare: '$2.30' },
      { distance: '25.3km - 26.2km', fare: '$2.32' },
      { distance: '26.3km - 27.2km', fare: '$2.33' },
      { distance: '27.3km - 28.2km', fare: '$2.34' },
      { distance: '28.3km - 29.2km', fare: '$2.35' },
      { distance: '29.3km - 30.2km', fare: '$2.36' },
      { distance: '30.3km - 31.2km', fare: '$2.37' },
      { distance: '31.3km - 32.2km', fare: '$2.38' },
      { distance: '32.3km - 33.2km', fare: '$2.39' },
      { distance: '33.3km - 34.2km', fare: '$2.40' },
      { distance: '34.3km - 35.2km', fare: '$2.41' },
      { distance: '35.3km - 36.2km', fare: '$2.42' },
      { distance: '36.3km - 37.2km', fare: '$2.43' },
      { distance: '37.3km - 38.2km', fare: '$2.44' },
      { distance: '38.3km - 39.2km', fare: '$2.45' },
      { distance: '39.3km - 40.2km', fare: '$2.46' },
      { distance: 'Over 40.2km', fare: '$2.47' },
    ],
    Workfare: [
      { distance: 'Up to 3.2km', fare: '$0.78' },
      { distance: '3.3km - 4.2km', fare: '$0.86' },
      { distance: '4.3km - 5.2km', fare: '$0.95' },
      { distance: '5.3km - 6.2km', fare: '$1.03' },
      { distance: '6.3km - 7.2km', fare: '$1.10' },
      { distance: '7.3km - 8.2km', fare: '$1.16' },
      { distance: '8.3km - 9.2km', fare: '$1.22' },
      { distance: '9.3km - 10.2km', fare: '$1.25' },
      { distance: '10.3km - 11.2km', fare: '$1.28' },
      { distance: '11.3km - 12.2km', fare: '$1.31' },
      { distance: '12.3km - 13.2km', fare: '$1.34' },
      { distance: '13.3km - 14.2km', fare: '$1.37' },
      { distance: '14.3km - 15.2km', fare: '$1.40' },
      { distance: '15.3km - 16.2km', fare: '$1.43' },
      { distance: '16.3km - 17.2km', fare: '$1.46' },
      { distance: '17.3km - 18.2km', fare: '$1.49' },
      { distance: '18.3km - 19.2km', fare: '$1.52' },
      { distance: '19.3km - 20.2km', fare: '$1.55' },
      { distance: '20.3km - 21.2km', fare: '$1.58' },
      { distance: '21.3km - 22.2km', fare: '$1.61' },
      { distance: '22.3km - 23.2km', fare: '$1.64' },
      { distance: '23.3km - 24.2km', fare: '$1.66' },
      { distance: '24.3km - 25.2km', fare: '$1.67' },
      { distance: '25.3km - 26.2km', fare: '$1.68' },
      { distance: '26.3km - 27.2km', fare: '$1.69' },
      { distance: '27.3km - 28.2km', fare: '$1.70' },
      { distance: '28.3km - 29.2km', fare: '$1.71' },
      { distance: '29.3km - 30.2km', fare: '$1.72' },
      { distance: '30.3km - 31.2km', fare: '$1.73' },
      { distance: '31.3km - 32.2km', fare: '$1.74' },
      { distance: '32.3km - 33.2km', fare: '$1.75' },
      { distance: '33.3km - 34.2km', fare: '$1.76' },
      { distance: '34.3km - 35.2km', fare: '$1.77' },
      { distance: '35.3km - 36.2km', fare: '$1.78' },
      { distance: '36.3km - 37.2km', fare: '$1.79' },
      { distance: '37.3km - 38.2km', fare: '$1.80' },
      { distance: '38.3km - 39.2km', fare: '$1.81' },
      { distance: '39.3km - 40.2km', fare: '$1.82' },
      { distance: 'Over 40.2km', fare: '$1.83' },
    ],
    PersonWithDisabilities: [
      { distance: 'Up to 3.2km', fare: '$0.69' },
      { distance: '3.3 – 4.2km', fare: '$0.76' },
      { distance: '4.3 – 5.2km', fare: '$0.84' },
      { distance: '5.3 – 6.2km', fare: '$0.91' },
      { distance: '6.3 – 7.2km', fare: '$0.97' },
      { distance: 'Over 7.2km', fare: '$1.03' },
    ],
    SeniorCitizen: [
      { distance: 'Up to 3.2km', fare: '$0.69' },
      { distance: '3.3 – 4.2km', fare: '$0.76' },
      { distance: '4.3 – 5.2km', fare: '$0.84' },
      { distance: '5.3 – 6.2km', fare: '$0.91' },
      { distance: '6.3 – 7.2km', fare: '$0.97' },
      { distance: 'Over 7.2km', fare: '$1.03' },
    ],
    Student: [
      { distance: 'Up to 3.2km', fare: '$0.52' },
      { distance: '3.3 – 4.2km', fare: '$0.57' },
      { distance: '4.3 – 5.2km', fare: '$0.63' },
      { distance: '5.3 – 6.2km', fare: '$0.68' },
      { distance: '6.3 – 7.2km', fare: '$0.71' },
      { distance: 'Over 7.2km', fare: '$0.74' },
    ],
  },
  mrt: {
    Adult: {
      peak: [
        { distance: 'Up to 3.2km', fare: '$1.19' },
        { distance: '3.3km - 4.2km', fare: '$1.29' },
        { distance: '4.3km - 5.2km', fare: '$1.40' },
        { distance: '5.3km - 6.2km', fare: '$1.50' },
        { distance: '6.3km - 7.2km', fare: '$1.59' },
        { distance: '7.3km - 8.2km', fare: '$1.66' },
        { distance: '8.3km - 9.2km', fare: '$1.73' },
        { distance: '9.3km - 10.2km', fare: '$1.77' },
        { distance: '10.3km - 11.2km', fare: '$1.81' },
        { distance: '11.3km - 12.2km', fare: '$1.85' },
        { distance: '12.3km - 13.2km', fare: '$1.89' },
        { distance: '13.3km - 14.2km', fare: '$1.93' },
        { distance: '14.3km - 15.2km', fare: '$1.98' },
        { distance: '15.3km - 16.2km', fare: '$2.02' },
        { distance: '16.3km - 17.2km', fare: '$2.06' },
        { distance: '17.3km - 18.2km', fare: '$2.10' },
        { distance: '18.3km - 19.2km', fare: '$2.14' },
        { distance: '19.3km - 20.2km', fare: '$2.17' },
        { distance: '20.3km - 21.2km', fare: '$2.20' },
        { distance: '21.3km - 22.2km', fare: '$2.23' },
        { distance: '22.3km - 23.2km', fare: '$2.26' },
        { distance: '23.3km - 24.2km', fare: '$2.28' },
        { distance: '24.3km - 25.2km', fare: '$2.30' },
        { distance: '25.3km - 26.2km', fare: '$2.32' },
        { distance: '26.3km - 27.2km', fare: '$2.33' },
        { distance: '27.3km - 28.2km', fare: '$2.34' },
        { distance: '28.3km - 29.2km', fare: '$2.35' },
        { distance: '29.3km - 30.2km', fare: '$2.36' },
        { distance: '30.3km - 31.2km', fare: '$2.37' },
        { distance: '31.3km - 32.2km', fare: '$2.38' },
        { distance: '32.3km - 33.2km', fare: '$2.39' },
        { distance: '33.3km - 34.2km', fare: '$2.40' },
        { distance: '34.3km - 35.2km', fare: '$2.41' },
        { distance: '35.3km - 36.2km', fare: '$2.42' },
        { distance: '36.3km - 37.2km', fare: '$2.43' },
        { distance: '37.3km - 38.2km', fare: '$2.44' },
        { distance: '38.3km - 39.2km', fare: '$2.45' },
        { distance: '39.3km - 40.2km', fare: '$2.46' },
        { distance: 'Over 40.2km', fare: '$2.47' },
      ],
      offPeak: [
        { distance: 'Up to 3.2km', fare: '$0.69' },
        { distance: '3.3km - 4.2km', fare: '$0.79' },
        { distance: '4.3km - 5.2km', fare: '$0.90' },
        { distance: '5.3km - 6.2km', fare: '$1.00' },
        { distance: '6.3km - 7.2km', fare: '$1.09' },
        { distance: '7.3km - 8.2km', fare: '$1.16' },
        { distance: '8.3km - 9.2km', fare: '$1.23' },
        { distance: '9.3km - 10.2km', fare: '$1.27' },
        { distance: '10.3km - 11.2km', fare: '$1.31' },
        { distance: '11.3km - 12.2km', fare: '$1.35' },
        { distance: '12.3km - 13.2km', fare: '$1.39' },
        { distance: '13.3km - 14.2km', fare: '$1.43' },
        { distance: '14.3km - 15.2km', fare: '$1.48' },
        { distance: '15.3km - 16.2km', fare: '$1.52' },
        { distance: '16.3km - 17.2km', fare: '$1.56' },
        { distance: '17.3km - 18.2km', fare: '$1.60' },
        { distance: '18.3km - 19.2km', fare: '$1.64' },
        { distance: '19.3km - 20.2km', fare: '$1.67' },
        { distance: '20.3km - 21.2km', fare: '$1.70' },
        { distance: '21.3km - 22.2km', fare: '$1.73' },
        { distance: '22.3km - 23.2km', fare: '$1.76' },
        { distance: '23.3km - 24.2km', fare: '$1.78' },
        { distance: '24.3km - 25.2km', fare: '$1.80' },
        { distance: '25.3km - 26.2km', fare: '$1.82' },
        { distance: '26.3km - 27.2km', fare: '$1.83' },
        { distance: '27.3km - 28.2km', fare: '$1.84' },
        { distance: '28.3km - 29.2km', fare: '$1.85' },
        { distance: '29.3km - 30.2km', fare: '$1.86' },
        { distance: '30.3km - 31.2km', fare: '$1.87' },
        { distance: '31.3km - 32.2km', fare: '$1.88' },
        { distance: '32.3km - 33.2km', fare: '$1.89' },
        { distance: '33.3km - 34.2km', fare: '$1.90' },
        { distance: '34.3km - 35.2km', fare: '$1.91' },
        { distance: '35.3km - 36.2km', fare: '$1.92' },
        { distance: '36.3km - 37.2km', fare: '$1.93' },
        { distance: '37.3km - 38.2km', fare: '$1.94' },
        { distance: '38.3km - 39.2km', fare: '$1.95' },
        { distance: '39.3km - 40.2km', fare: '$1.96' },
        { distance: 'Over 40.2km', fare: '$1.97' },
      ],
    },
    Workfare: {
      peak: [
        { distance: 'Up to 3.2km', fare: '$0.78' },
        { distance: '3.3km - 4.2km', fare: '$0.86' },
        { distance: '4.3km - 5.2km', fare: '$0.95' },
        { distance: '5.3km - 6.2km', fare: '$1.03' },
        { distance: '6.3km - 7.2km', fare: '$1.10' },
        { distance: '7.3km - 8.2km', fare: '$1.16' },
        { distance: '8.3km - 9.2km', fare: '$1.22' },
        { distance: '9.3km - 10.2km', fare: '$1.25' },
        { distance: '10.3km - 11.2km', fare: '$1.28' },
        { distance: '11.3km - 12.2km', fare: '$1.31' },
        { distance: '12.3km - 13.2km', fare: '$1.34' },
        { distance: '13.3km - 14.2km', fare: '$1.37' },
        { distance: '14.3km - 15.2km', fare: '$1.40' },
        { distance: '15.3km - 16.2km', fare: '$1.43' },
        { distance: '16.3km - 17.2km', fare: '$1.46' },
        { distance: '17.3km - 18.2km', fare: '$1.49' },
        { distance: '18.3km - 19.2km', fare: '$1.52' },
        { distance: '19.3km - 20.2km', fare: '$1.55' },
        { distance: '20.3km - 21.2km', fare: '$1.58' },
        { distance: '21.3km - 22.2km', fare: '$1.61' },
        { distance: '22.3km - 23.2km', fare: '$1.64' },
        { distance: '23.3km - 24.2km', fare: '$1.66' },
        { distance: '24.3km - 25.2km', fare: '$1.67' },
        { distance: '25.3km - 26.2km', fare: '$1.68' },
        { distance: '26.3km - 27.2km', fare: '$1.69' },
        { distance: '27.3km - 28.2km', fare: '$1.70' },
        { distance: '28.3km - 29.2km', fare: '$1.71' },
        { distance: '29.3km - 30.2km', fare: '$1.72' },
        { distance: '30.3km - 31.2km', fare: '$1.73' },
        { distance: '31.3km - 32.2km', fare: '$1.74' },
        { distance: '32.3km - 33.2km', fare: '$1.75' },
        { distance: '33.3km - 34.2km', fare: '$1.76' },
        { distance: '34.3km - 35.2km', fare: '$1.77' },
        { distance: '35.3km - 36.2km', fare: '$1.78' },
        { distance: '36.3km - 37.2km', fare: '$1.79' },
        { distance: '37.3km - 38.2km', fare: '$1.80' },
        { distance: '38.3km - 39.2km', fare: '$1.81' },
        { distance: '39.3km - 40.2km', fare: '$1.82' },
        { distance: 'Over 40.2km', fare: '$1.83' },
      ],
      offPeak: [
        { distance: 'Up to 3.2km', fare: '$0.28' },
        { distance: '3.3km - 4.2km', fare: '$0.36' },
        { distance: '4.3km - 5.2km', fare: '$0.45' },
        { distance: '5.3km - 6.2km', fare: '$0.53' },
        { distance: '6.3km - 7.2km', fare: '$0.60' },
        { distance: '7.3km - 8.2km', fare: '$0.66' },
        { distance: '8.3km - 9.2km', fare: '$0.72' },
        { distance: '9.3km - 10.2km', fare: '$0.75' },
        { distance: '10.3km - 11.2km', fare: '$0.78' },
        { distance: '11.3km - 12.2km', fare: '$0.81' },
        { distance: '12.3km - 13.2km', fare: '$0.84' },
        { distance: '13.3km - 14.2km', fare: '$0.87' },
        { distance: '14.3km - 15.2km', fare: '$0.90' },
        { distance: '15.3km - 16.2km', fare: '$0.93' },
        { distance: '16.3km - 17.2km', fare: '$0.96' },
        { distance: '17.3km - 18.2km', fare: '$0.99' },
        { distance: '18.3km - 19.2km', fare: '$1.02' },
        { distance: '19.3km - 20.2km', fare: '$1.05' },
        { distance: '20.3km - 21.2km', fare: '$1.08' },
        { distance: '21.3km - 22.2km', fare: '$1.11' },
        { distance: '22.3km - 23.2km', fare: '$1.14' },
        { distance: '23.3km - 24.2km', fare: '$1.16' },
        { distance: '24.3km - 25.2km', fare: '$1.17' },
        { distance: '25.3km - 26.2km', fare: '$1.18' },
        { distance: '26.3km - 27.2km', fare: '$1.19' },
        { distance: '27.3km - 28.2km', fare: '$1.20' },
        { distance: '28.3km - 29.2km', fare: '$1.21' },
        { distance: '29.3km - 30.2km', fare: '$1.22' },
        { distance: '30.3km - 31.2km', fare: '$1.23' },
        { distance: '31.3km - 32.2km', fare: '$1.24' },
        { distance: '32.3km - 33.2km', fare: '$1.25' },
        { distance: '33.3km - 34.2km', fare: '$1.26' },
        { distance: '34.3km - 35.2km', fare: '$1.27' },
        { distance: '35.3km - 36.2km', fare: '$1.28' },
        { distance: '36.3km - 37.2km', fare: '$1.29' },
        { distance: '37.3km - 38.2km', fare: '$1.30' },
        { distance: '38.3km - 39.2km', fare: '$1.31' },
        { distance: '39.3km - 40.2km', fare: '$1.32' },
        { distance: 'Over 40.2km', fare: '$1.33' },
      ],
    },
    PersonWithDisabilities: {
      peak: [
        { distance: 'Up to 3.2km', fare: '$0.69' },
        { distance: '3.3km - 4.2km', fare: '$0.76' },
        { distance: '4.3km - 5.2km', fare: '$0.84' },
        { distance: '5.3km - 6.2km', fare: '$0.91' },
        { distance: '6.3km - 7.2km', fare: '$0.97' },
        { distance: '7.3km - 8.2km', fare: '$1.03' },
        { distance: '8.3km - 9.2km', fare: '$1.03' },
        { distance: '9.3km - 10.2km', fare: '$1.03' },
        { distance: '10.3km - 11.2km', fare: '$1.03' },
        { distance: '11.3km - 15.2km', fare: '$1.03' },
        { distance: '15.3km - 19.2km', fare: '$1.03' },
        { distance: '19.3km - 23.2km', fare: '$1.03' },
        { distance: 'Over 23.2km', fare: '$1.03' },
      ],
      offPeak: [
        { distance: 'Up to 3.2km', fare: '$0.19' },
        { distance: '3.3km - 4.2km', fare: '$0.26' },
        { distance: '4.3km - 5.2km', fare: '$0.34' },
        { distance: '5.3km - 6.2km', fare: '$0.41' },
        { distance: '6.3km - 7.2km', fare: '$0.47' },
        { distance: '7.3km - 8.2km', fare: '$0.53' },
        { distance: '8.3km - 9.2km', fare: '$0.53' },
        { distance: '9.3km - 10.2km', fare: '$0.53' },
        { distance: '10.3km - 11.2km', fare: '$0.53' },
        { distance: '11.3km - 15.2km', fare: '$0.53' },
        { distance: '15.3km - 19.2km', fare: '$0.53' },
        { distance: '19.3km - 23.2km', fare: '$0.53' },
        { distance: 'Over 23.2km', fare: '$0.53' },
      ],
    },
    SeniorCitizen: {
      peak: [
        { distance: 'Up to 3.2km', fare: '$0.69' },
        { distance: '3.3km - 4.2km', fare: '$0.76' },
        { distance: '4.3km - 5.2km', fare: '$0.84' },
        { distance: '5.3km - 6.2km', fare: '$0.91' },
        { distance: '6.3km - 7.2km', fare: '$0.97' },
        { distance: '7.3km - 8.2km', fare: '$1.03' },
        { distance: '8.3km - 9.2km', fare: '$1.03' },
        { distance: '9.3km - 11.2km', fare: '$1.03' },
        { distance: '11.3km - 15.2km', fare: '$1.03' },
        { distance: '15.3km - 19.2km', fare: '$1.03' },
        { distance: '19.3km - 23.2km', fare: '$1.03' },
        { distance: 'Over 23.2km', fare: '$1.03' },
      ],
      offPeak: [
        { distance: 'Up to 3.2km', fare: '$0.19' },
        { distance: '3.3km - 4.2km', fare: '$0.26' },
        { distance: '4.3km - 5.2km', fare: '$0.34' },
        { distance: '5.3km - 6.2km', fare: '$0.41' },
        { distance: '6.3km - 7.2km', fare: '$0.47' },
        { distance: '7.3km - 8.2km', fare: '$0.53' },
        { distance: '8.3km - 9.2km', fare: '$0.53' },
        { distance: '9.3km - 11.2km', fare: '$0.53' },
        { distance: '11.3km - 15.2km', fare: '$0.53' },
        { distance: '15.3km - 19.2km', fare: '$0.53' },
        { distance: '19.3km - 23.2km', fare: '$0.53' },
        { distance: 'Over 23.2km', fare: '$0.53' },
      ],
    },
    Student: {
      peak: [
        { distance: 'Up to 3.2km', fare: '$0.52' },
        { distance: '3.3km - 4.2km', fare: '$0.57' },
        { distance: '4.3km - 5.2km', fare: '$0.63' },
        { distance: '5.3km - 6.2km', fare: '$0.68' },
        { distance: '6.3km - 7.2km', fare: '$0.71' },
        { distance: '7.3km - 8.2km', fare: '$0.74' },
        { distance: '8.3km - 9.2km', fare: '$0.74' },
        { distance: '9.3km - 11.2km', fare: '$0.74' },
        { distance: '11.3km - 15.2km', fare: '$0.74' },
        { distance: '15.3km - 19.2km', fare: '$0.74' },
        { distance: '19.3km - 23.2km', fare: '$0.74' },
        { distance: 'Over 23.2km', fare: '$0.74' },
      ],
      offPeak: [
        { distance: 'Up to 3.2km', fare: '$0.02' },
        { distance: '3.3km - 4.2km', fare: '$0.07' },
        { distance: '4.3km - 5.2km', fare: '$0.13' },
        { distance: '5.3km - 6.2km', fare: '$0.18' },
        { distance: '6.3km - 7.2km', fare: '$0.21' },
        { distance: '7.3km - 8.2km', fare: '$0.24' },
        { distance: '8.3km - 9.2km', fare: '$0.24' },
        { distance: '9.3km - 11.2km', fare: '$0.24' },
        { distance: '11.3km - 15.2km', fare: '$0.24' },
        { distance: '15.3km - 19.2km', fare: '$0.24' },
        { distance: '19.3km - 23.2km', fare: '$0.24' },
        { distance: 'Over 23.2km', fare: '$0.24' },
      ],
    },
  },
};

export default function FaresScreen() {
  const [mode, setMode] = useState<TransportMode>('bus');
  const [group, setGroup] = useState<CommuterGroup>('Adult');
  const [mrtTiming, setMrtTiming] = useState<MrtTiming>('peak');

  const [fontsLoaded] = useFonts({
    'Inter-Regular': Inter_400Regular,
    'Inter-SemiBold': Inter_600SemiBold,
  });

  if (!fontsLoaded) {
    return null;
  }

  const getFareData = () => {
    if (mode === 'mrt') {
      const groupKey = group === 'Person with Disabilities' ? 'PersonWithDisabilities' :
                      group === 'Senior Citizen' ? 'SeniorCitizen' :
                      group;
      return FARE_DATA.mrt[groupKey as keyof typeof FARE_DATA.mrt]?.[mrtTiming] || [];
    } else {
      const groupKey = group === 'Person with Disabilities' ? 'PersonWithDisabilities' :
                      group === 'Senior Citizen' ? 'SeniorCitizen' :
                      group;
      return FARE_DATA.bus[groupKey as keyof typeof FARE_DATA.bus] || [];
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Fare Tables</Text>

      <View style={styles.modeSelector}>
        <TouchableOpacity
          style={[styles.modeButton, mode === 'bus' && styles.modeButtonActive]}
          onPress={() => setMode('bus')}>
          <Bus
            size={24}
            color={mode === 'bus' ? '#007AFF' : '#6B7280'}
            style={styles.modeIcon}
          />
          <Text
            style={[
              styles.modeButtonText,
              mode === 'bus' && styles.modeButtonTextActive,
            ]}>
            Bus
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.modeButton, mode === 'mrt' && styles.modeButtonActive]}
          onPress={() => setMode('mrt')}>
          <Train
            size={24}
            color={mode === 'mrt' ? '#007AFF' : '#6B7280'}
            style={styles.modeIcon}
          />
          <Text
            style={[
              styles.modeButtonText,
              mode === 'mrt' && styles.modeButtonTextActive,
            ]}>
            MRT
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.groupSelector}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {(['Adult', 'Student', 'Senior Citizen', 'Person with Disabilities', 'Workfare'] as CommuterGroup[]).map((g) => (
            <TouchableOpacity
              key={g}
              style={[styles.groupButton, group === g && styles.groupButtonActive]}
              onPress={() => setGroup(g)}>
              <Text
                style={[
                  styles.groupButtonText,
                  group === g && styles.groupButtonTextActive,
                ]}>
                {g}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {mode === 'mrt' && (
        <View style={styles.timingSelector}>
          <TouchableOpacity
            style={[styles.timingButton, mrtTiming === 'peak' && styles.timingButtonActive]}
            onPress={() => setMrtTiming('peak')}>
            <Text
              style={[
                styles.timingButtonText,
                mrtTiming === 'peak' && styles.timingButtonTextActive,
              ]}>
              Regular Hours
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.timingButton, mrtTiming === 'offPeak' && styles.timingButtonActive]}
            onPress={() => setMrtTiming('offPeak')}>
            <Text
              style={[
                styles.timingButtonText,
                mrtTiming === 'offPeak' && styles.timingButtonTextActive,
              ]}>
              Before 7:45 AM
            </Text>
          </TouchableOpacity>
        </View>
      )}

      <View style={styles.fareTable}>
        <View style={styles.tableHeader}>
          <Text style={styles.tableHeaderText}>Distance</Text>
          <Text style={styles.tableHeaderText}>Fare</Text>
        </View>
        <ScrollView style={styles.tableBody}>
          {getFareData().map((item, index) => (
            <View key={index} style={styles.tableRow}>
              <Text style={styles.tableCell}>{item.distance}</Text>
              <Text style={[styles.tableCell, styles.fareCell]}>{item.fare}</Text>
            </View>
          ))}
        </ScrollView>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F9FA',
    padding: 20,
    paddingTop: 60,
  },
  title: {
    fontFamily: 'Inter-SemiBold',
    fontSize: 32,
    marginBottom: 24,
    color: '#1A1A1A',
  },
  modeSelector: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 24,
  },
  modeButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    backgroundColor: 'white',
    borderRadius: 12,
    gap: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 3,
  },
  modeButtonActive: {
    backgroundColor: '#EBF5FF',
  },
  modeIcon: {
    marginRight: 4,
  },
  modeButtonText: {
    fontFamily: 'Inter-SemiBold',
    fontSize: 16,
    color: '#6B7280',
  },
  modeButtonTextActive: {
    color: '#007AFF',
  },
  groupSelector: {
    marginBottom: 24,
  },
  groupButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: 'white',
    borderRadius: 20,
    marginRight: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 3,
  },
  groupButtonActive: {
    backgroundColor: '#007AFF',
  },
  groupButtonText: {
    fontFamily: 'Inter-Regular',
    fontSize: 14,
    color: '#6B7280',
  },
  groupButtonTextActive: {
    color: 'white',
  },
  timingSelector: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 24,
  },
  timingButton: {
    flex: 1,
    padding: 12,
    backgroundColor: 'white',
    borderRadius: 8,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 3,
  },
  timingButtonActive: {
    backgroundColor: '#007AFF',
  },
  timingButtonText: {
    fontFamily: 'Inter-Regular',
    fontSize: 14,
    color: '#6B7280',
  },
  timingButtonTextActive: {
    color: 'white',
  },
  fareTable: {
    flex: 1,
    backgroundColor: 'white',
    borderRadius: 12,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 3,
  },
  tableHeader: {
    flexDirection: 'row',
    backgroundColor: '#F9FAFB',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E5E5',
  },
  tableHeaderText: {
    flex: 1,
    fontFamily: 'Inter-SemiBold',
    fontSize: 14,
    color: '#6B7280',
  },
  tableBody: {
    flex: 1,
  },
  tableRow: {
    flexDirection: 'row',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E5E5',
  },
  tableCell: {
    flex: 1,
    fontFamily: 'Inter-Regular',
    fontSize: 14,
    color: '#1A1A1A',
  },
  fareCell: {
    color: '#007AFF',
    fontFamily: 'Inter-SemiBold',
  },
});