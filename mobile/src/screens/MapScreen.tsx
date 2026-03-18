import React, { useRef, useState, useEffect, useMemo } from 'react';
import { View, Text, TextInput, StyleSheet, TouchableOpacity } from 'react-native';
import MapView, { Marker, Callout } from 'react-native-maps';
import { useQuery } from '@tanstack/react-query';
import { useNavigation } from '@react-navigation/native';
import * as Location from 'expo-location';
import { Ionicons } from '@expo/vector-icons';
import { getVenues } from '../api/client';
import { colors, fonts } from '../theme';

const NYC_REGION = {
  latitude: 40.735,
  longitude: -73.99,
  latitudeDelta: 0.08,
  longitudeDelta: 0.08,
};

export function MapScreen() {
  const navigation = useNavigation<any>();
  const mapRef = useRef<MapView>(null);
  const [locationGranted, setLocationGranted] = useState(false);
  const [search, setSearch] = useState('');

  const { data: venues = [] } = useQuery({
    queryKey: ['venues'],
    queryFn: () => getVenues(),
  });

  useEffect(() => {
    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      setLocationGranted(status === 'granted');
    })();
  }, []);

  const [region, setRegion] = useState(NYC_REGION);

  const handleLocateMe = async () => {
    try {
      const loc = await Location.getCurrentPositionAsync({});
      mapRef.current?.animateToRegion({
        latitude: loc.coords.latitude,
        longitude: loc.coords.longitude,
        latitudeDelta: 0.015,
        longitudeDelta: 0.015,
      }, 800);
    } catch {}
  };

  const handleZoom = (factor: number) => {
    const newRegion = {
      ...region,
      latitudeDelta: region.latitudeDelta * factor,
      longitudeDelta: region.longitudeDelta * factor,
    };
    setRegion(newRegion);
    mapRef.current?.animateToRegion(newRegion, 300);
  };

  const filteredVenues = useMemo(() => {
    const q = search.toLowerCase().trim();
    return venues.filter((v) => {
      if (v.latitude == null || v.longitude == null) return false;
      if (!q) return true;
      return v.name.toLowerCase().includes(q) || v.neighborhood?.toLowerCase().includes(q);
    });
  }, [venues, search]);

  return (
    <View style={styles.container}>
      <MapView
        ref={mapRef}
        style={styles.map}
        initialRegion={NYC_REGION}
        showsUserLocation={locationGranted}
        scrollEnabled={true}
        zoomEnabled={true}
        rotateEnabled={true}
        onRegionChangeComplete={setRegion}
      >
        {filteredVenues.map((venue) => (
          <Marker
            key={venue.id}
            coordinate={{
              latitude: venue.latitude!,
              longitude: venue.longitude!,
            }}
          >
            <View style={styles.pin}>
              <Ionicons name="ellipse" size={10} color={colors.white} />
            </View>
            <Callout
              onPress={() =>
                navigation.navigate('VenueDetail', { venueId: venue.id })
              }
            >
              <View style={styles.callout}>
                <Text style={styles.calloutTitle}>{venue.name}</Text>
                <Text style={styles.calloutSub}>{venue.neighborhood}</Text>
              </View>
            </Callout>
          </Marker>
        ))}
      </MapView>
      <View style={styles.searchBar}>
        <Ionicons name="search" size={18} color={colors.textMuted} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search bars..."
          placeholderTextColor={colors.textMuted}
          value={search}
          onChangeText={setSearch}
          returnKeyType="search"
        />
        {search.length > 0 && (
          <TouchableOpacity onPress={() => setSearch('')}>
            <Ionicons name="close-circle" size={18} color={colors.textMuted} />
          </TouchableOpacity>
        )}
      </View>
      <View style={styles.mapControls}>
        <TouchableOpacity style={styles.controlBtn} onPress={() => handleZoom(0.5)} activeOpacity={0.8}>
          <Ionicons name="add" size={22} color={colors.olive} />
        </TouchableOpacity>
        <TouchableOpacity style={styles.controlBtn} onPress={() => handleZoom(2)} activeOpacity={0.8}>
          <Ionicons name="remove" size={22} color={colors.olive} />
        </TouchableOpacity>
        {locationGranted && (
          <TouchableOpacity style={styles.controlBtn} onPress={handleLocateMe} activeOpacity={0.8}>
            <Ionicons name="locate" size={22} color={colors.olive} />
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  map: {
    flex: 1,
  },
  searchBar: {
    position: 'absolute',
    top: 60,
    left: 16,
    right: 16,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(253,248,240,0.95)',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: colors.sage,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    fontFamily: fonts.body,
    color: colors.textDark,
    padding: 0,
  },
  pin: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: colors.olive,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: colors.white,
  },
  callout: {
    padding: 4,
    minWidth: 120,
  },
  calloutTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.olive,
  },
  calloutSub: {
    fontSize: 12,
    color: colors.textMuted,
    marginTop: 2,
  },
  mapControls: {
    position: 'absolute',
    bottom: 100,
    right: 16,
    gap: 8,
  },
  controlBtn: {
    backgroundColor: 'rgba(253,248,240,0.95)',
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: colors.sage,
  },
});
