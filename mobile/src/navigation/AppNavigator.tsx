import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Text, View } from 'react-native';

import { FeedScreen } from '../screens/FeedScreen';
import { SearchScreen } from '../screens/SearchScreen';
import { MapScreen } from '../screens/MapScreen';
import { RateScreen } from '../screens/RateScreen';
import { ProfileScreen } from '../screens/ProfileScreen';
import { VenueDetailScreen } from '../screens/VenueDetailScreen';
import { LoginScreen } from '../screens/LoginScreen';
import { useAuth } from '../context/AuthContext';
import { colors, fonts } from '../theme';

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

function TabIcon({ label, focused }: { label: string; focused: boolean }) {
  const icons: Record<string, string> = {
    Feed: '🍸',
    Search: '🔍',
    Map: '🗺️',
    Rate: '🫒',
    Profile: '👤',
  };
  return (
    <View style={{
      alignItems: 'center',
      justifyContent: 'center',
      paddingTop: 4,
    }}>
      <Text style={{ fontSize: 22, opacity: focused ? 1 : 0.45 }}>
        {icons[label] || '•'}
      </Text>
      {focused && (
        <View style={{
          width: 5,
          height: 5,
          borderRadius: 3,
          backgroundColor: colors.olive,
          marginTop: 2,
        }} />
      )}
    </View>
  );
}

function MainTabs() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarIcon: ({ focused }) => <TabIcon label={route.name} focused={focused} />,
        tabBarActiveTintColor: colors.olive,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarLabelStyle: {
          fontFamily: fonts.bodyMedium,
          fontSize: 10,
          marginTop: -2,
        },
        tabBarStyle: {
          backgroundColor: colors.cream,
          borderTopWidth: 2,
          borderTopColor: colors.sage,
          paddingBottom: 4,
          height: 85,
        },
      })}
    >
      <Tab.Screen name="Feed" component={FeedScreen} />
      <Tab.Screen name="Search" component={SearchScreen} />
      <Tab.Screen name="Map" component={MapScreen} />
      <Tab.Screen name="Rate" component={RateScreen} />
      <Tab.Screen name="Profile" component={ProfileScreen} />
    </Tab.Navigator>
  );
}

export function AppNavigator() {
  const { isLoggedIn, isLoading } = useAuth();

  if (isLoading) {
    return (
      <View style={{
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: colors.cream,
      }}>
        <Text style={{ fontSize: 56 }}>🫒</Text>
        <Text style={{
          fontSize: 22,
          fontFamily: fonts.heading,
          color: colors.olive,
          marginTop: 12,
          letterSpacing: 2,
        }}>
          olove
        </Text>
        <Text style={{
          fontSize: 11,
          fontFamily: fonts.headingRegular,
          color: colors.fern,
          letterSpacing: 3,
          marginTop: 2,
        }}>
          ~ martinis ~
        </Text>
      </View>
    );
  }

  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      {isLoggedIn ? (
        <>
          <Stack.Screen name="Main" component={MainTabs} />
          <Stack.Screen
            name="VenueDetail"
            component={VenueDetailScreen}
            options={{
              headerShown: true,
              headerTitle: '',
              headerBackTitle: 'Back',
              headerTintColor: colors.olive,
              headerStyle: {
                backgroundColor: colors.cream,
              },
            }}
          />
        </>
      ) : (
        <Stack.Screen name="Login" component={LoginScreen} />
      )}
    </Stack.Navigator>
  );
}
