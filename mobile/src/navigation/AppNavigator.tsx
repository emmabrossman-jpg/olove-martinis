import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Text, View } from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';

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
  const iconColor = focused ? colors.olive : colors.textMuted;
  const size = 24;
  const iconMap: Record<string, React.ReactNode> = {
    Feed: <MaterialCommunityIcons name="glass-cocktail" size={size} color={iconColor} />,
    Search: <Ionicons name="search" size={size} color={iconColor} />,
    Map: <Ionicons name="map-outline" size={size} color={iconColor} />,
    Rate: <MaterialCommunityIcons name="fruit-citrus" size={size} color={iconColor} />,
    Profile: <Ionicons name="person-outline" size={size} color={iconColor} />,
  };
  return (
    <View style={{
      alignItems: 'center',
      justifyContent: 'center',
      paddingTop: 4,
    }}>
      {iconMap[label] || <Text>•</Text>}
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
          fontFamily: fonts.body,
          fontSize: 11,
          letterSpacing: 0.5,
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
        <MaterialCommunityIcons name="fruit-citrus" size={56} color={colors.olive} />
        <Text style={{
          fontSize: 28,
          fontFamily: fonts.headingItalic,
          color: colors.olive,
          marginTop: 12,
          letterSpacing: 3,
        }}>
          olove
        </Text>
        <Text style={{
          fontSize: 13,
          fontFamily: fonts.headingItalic,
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
              headerBackTitleStyle: {
                fontFamily: fonts.body,
                fontSize: 14,
              },
              headerTintColor: colors.olive,
              headerShadowVisible: false,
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
