import React, { useState } from 'react';
import axios from 'axios';
import { useApp } from '../context/ThemeLangContext';
import { MapPin, Phone, Crosshair } from 'lucide-react';

const Centers = () => {
  const { t, lang } = useApp();
  const [centers, setCenters] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const fetchNearbyHospitals = (lat, lon) => {
    setLoading(true);
    // Overpass API query for hospitals within 5km (5000 meters)
    const query = `
      [out:json];
      (
        node["amenity"="hospital"](around:5000,${lat},${lon});
        node["amenity"="clinic"](around:5000,${lat},${lon});
        way["amenity"="hospital"](around:5000,${lat},${lon});
      );
      out center;
    `;
    
    const url = `https://overpass-api.de/api/interpreter?data=${encodeURIComponent(query)}`;
    
    axios.get(url).then(res => {
      const elements = res.data.elements || [];
      const foundCenters = elements.map((el, idx) => {
        let address = [];
        if (el.tags?.['addr:housenumber']) address.push(el.tags['addr:housenumber']);
        if (el.tags?.['addr:street']) address.push(el.tags['addr:street']);
        if (el.tags?.['addr:suburb']) address.push(el.tags['addr:suburb']);
        if (el.tags?.['addr:city'] || el.tags?.['addr:village'] || el.tags?.['addr:town']) {
            address.push(el.tags['addr:city'] || el.tags['addr:village'] || el.tags['addr:town']);
        }
        if (el.tags?.['addr:state']) address.push(el.tags['addr:state']);
        if (el.tags?.['addr:postcode']) address.push(el.tags['addr:postcode']);
        
        let fullAddress = address.join(', ');
        if (!fullAddress) {
           fullAddress = `${lang==='te'?'స్థానం':lang==='hi'?'स्थान':'Coordinates'} (Lat: ${(el.lat || el.center?.lat).toFixed(4)}, Lon: ${(el.lon || el.center?.lon).toFixed(4)})`;
        }

        return {
          id: idx,
          name: el.tags?.['name:'+lang] || el.tags?.name || (lang==='te'?'ఆరోగ్య కేంద్రం':lang==='hi'?'स्वास्थ्य केंद्र':'Health center'),
          location: fullAddress,
          contact: el.tags?.phone || (lang==='te'?'ఫోన్ నంబర్ అందుబాటులో లేదు':lang==='hi'?'फ़ोन नंबर उपलब्ध नहीं':'Phone unavailable'),
        };
      });
      setCenters(foundCenters);
      if(foundCenters.length === 0) setError("No health centers found within 5km of your location.");
      setLoading(false);
    }).catch(err => {
      setError("Failed to fetch nearby centers from map API.");
      setLoading(false);
    });
  };

  const handleLocate = () => {
    setError('');
    setCenters([]);
    if (!navigator.geolocation) {
      setError("Geolocation is not supported by your browser");
    } else {
      setLoading(true);
      navigator.geolocation.getCurrentPosition(
        (position) => {
          fetchNearbyHospitals(position.coords.latitude, position.coords.longitude);
        },
        () => {
          setError("Unable to retrieve your location. Please allow location permissions.");
          setLoading(false);
        }
      );
    }
  };

  return (
    <div className="centers">
      <h2 style={{ color: 'var(--primary-color)', marginBottom: '1rem' }}>{t('centers')}</h2>
      
      <p className="notice">{lang==='te'?'మీ అనుమతితో 5 కి.మీ. పరిధిలోని ఆసుపత్రుల కోసం మీ స్థానం ఓపెన్‌స్ట్రీట్‌మ్యాప్‌కు పంపబడుతుంది. వెళ్లే ముందు వివరాలు నిర్ధారించుకోండి.':lang==='hi'?'अनुमति मिलने पर आपका स्थान पाँच किलोमीटर के अंदर अस्पताल खोजने के लिए OpenStreetMap Overpass को भेजा जाता है। जाने से पहले जानकारी की पुष्टि करें।':'With your permission, your coordinates are sent to OpenStreetMap’s Overpass service to find facilities within 5 km. Confirm details before travelling.'}</p>
      <button 
        className="btn-primary" 
        onClick={handleLocate} 
        style={{ marginBottom: '2rem', display: 'flex', alignItems: 'center', gap: '0.5rem', justifyContent: 'center', maxWidth: '300px' }}
      >
        <Crosshair size={20} /> {lang==='te'?'సమీప ఆసుపత్రులు వెతకండి':lang==='hi'?'नज़दीकी अस्पताल खोजें':'Find Hospitals Near Me'}
      </button>

      {loading && <p>{lang==='te'?'ఆసుపత్రులు వెతుకుతున్నాం…':lang==='hi'?'अस्पताल ढूँढ रहे हैं…':'Locating hospitals within 5km...'}</p>}
      {error && <p style={{ color: 'red' }}>{lang==='te'?'కేంద్రాలు కనబడలేదు. మీ స్థాన అనుమతి, ఇంటర్నెట్ తనిఖీ చేయండి.':lang==='hi'?'स्थान अनुमति और इंटरनेट जाँचें।':error}</p>}
      
      {!loading && centers.length === 0 && !error && <p>{lang==='te'?'మీ ప్రదేశానికి దగ్గరలోని కేంద్రాలను కనుగొనడానికి పై బటన్ నొక్కండి.':lang==='hi'?'आसपास के अस्पताल खोजने के लिए ऊपर का बटन दबाएँ।':'Click the button above to use your GPS location and find centers.'}</p>}

      {centers.map(center => (
        <div key={center.id} className="list-item">
          <h3>{center.name}</h3>
          <p style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', margin: '0.5rem 0' }}>
            <MapPin size={18} color="var(--secondary-color)" /> {center.location}
          </p>
          <p style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Phone size={18} color="var(--primary-color)" /> {center.contact}
          </p>
        </div>
      ))}
    </div>
  );
};

export default Centers;
