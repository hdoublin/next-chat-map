import { Metadata } from 'next';
import Home from '../page';

interface ZipcodePageParams {
  params: {
    zipcode: string;
  };
}

export const dynamic = 'force-dynamic'; // Render dynamically at request time

export async function generateMetadata({ params }: ZipcodePageParams): Promise<Metadata> {
  const zipcode = params.zipcode ?? '';
  const zipcodes = zipcode ? zipcode.split('+') : [];
  const title = `Chat with your neighbors in ${zipcodes.join('+')} | co-app`;

  return {
    title,
    alternates: {
      canonical: `https://co-app.com/${zipcode}`,
    },
  };
}

export default async function ZipcodePage({ params }: ZipcodePageParams) {
  const zipcode = decodeURIComponent(params.zipcode ?? '');;
  const zipcodes = zipcode ? zipcode.split('+') : [];
  console.log('---- params ----', params);

  return <Home initialZipcodes={zipcodes} />;
}