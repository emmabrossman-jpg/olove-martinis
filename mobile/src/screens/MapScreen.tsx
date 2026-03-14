import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import MapView, { Marker, Callout } from 'react-native-maps';
import { useQuery } from '@tanstack/react-query';
import { useNavigation } from '@react-navigation/native';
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
  const { data: venues = [] } = useQuery({
    queryKey: ['venues'],
    queryFn: () => getVenues(),
  });

  const mappableVenues = venues.filter(
    (v) => v.latitude != null && v.longitude != null
  );

  return (
    <View style={styles.container}>
      <MapView style={styles.map} initialRegion={NYC_REGION}>
        {mappableVenues.map((venue) => (
          <Marker
            key={venue.id}
            coordinate={{
              latitude: venue.latitude!,
              longitude: venue.longitude!,
            }}
            pinColor={colors.olive}
          >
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
      <View style={styles.header}>
        <Text style={styles.headerTitle}>olove</Text>
        <Text style={styles.headerSub}>~ map ~</Text>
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
  header: {
    position: 'absolute',
    top: 60,
    alignSelf: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(253,248,240,0.92)',
    paddingHorizontal: 20,
    paddingVertical: 8,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: colors.sage,
  },
  headerTitle: {
    fontSize: 22,
    fontFamily: fonts.heading,
    color: colors.olive,
    letterSpacing: 2,
  },
  headerSub: {
    fontSize: 11,
    fontFamily: fonts.headingRegular,
    color: colors.fern,
    letterSpacing: 3,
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
});
