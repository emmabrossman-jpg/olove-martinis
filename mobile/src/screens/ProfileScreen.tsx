import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  SectionList,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getMe, getMyRatings, getMyWantToTryDetailed, updateProfile, WantToTryItem } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { OliveRating } from '../components/OliveRating';
import { Ionicons } from '@expo/vector-icons';
import { StripedBackground } from '../components/StripedBackground';
import { FeedItem } from '../types';
import { colors, fonts, spacing } from '../theme';

function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

// ── Editable field ──

function EditableField({
  label,
  value,
  placeholder,
  onSave,
  centerText,
  textStyle,
  placeholderStyle,
}: {
  label: string;
  value: string | null;
  placeholder: string;
  onSave: (val: string) => void;
  centerText?: boolean;
  textStyle?: any;
  placeholderStyle?: any;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value || '');

  if (editing) {
    return (
      <View style={fieldStyles.container}>
        {label ? <Text style={fieldStyles.label}>{label}</Text> : null}
        <View style={fieldStyles.editRow}>
          <TextInput
            style={[fieldStyles.input, centerText && { textAlign: 'center' }]}
            value={draft}
            onChangeText={setDraft}
            placeholder={placeholder}
            placeholderTextColor={colors.textMuted}
            autoFocus
          />
          <TouchableOpacity
            onPress={() => {
              onSave(draft.trim());
              setEditing(false);
            }}
          >
            <Text style={fieldStyles.save}>Save</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <TouchableOpacity style={fieldStyles.container} onPress={() => { setDraft(value || ''); setEditing(true); }}>
      {label ? <Text style={fieldStyles.label}>{label}</Text> : null}
      <Text style={[
        value ? (textStyle || fieldStyles.value) : (placeholderStyle || fieldStyles.placeholder),
        centerText && { textAlign: 'center' },
      ]}>
        {value || placeholder}
      </Text>
    </TouchableOpacity>
  );
}

const fieldStyles = StyleSheet.create({
  container: { flex: 1 },
  label: {
    fontSize: 11,
    fontFamily: fonts.bodyMedium,
    color: colors.olive,
    letterSpacing: 1.5,
    textTransform: 'uppercase',
    marginBottom: 4,
  },
  value: {
    fontSize: 15,
    fontFamily: fonts.bodySemiBold,
    color: colors.textDark,
  },
  placeholder: {
    fontSize: 14,
    fontFamily: fonts.body,
    color: colors.textMuted,
  },
  editRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  input: {
    flex: 1,
    fontSize: 15,
    fontFamily: fonts.body,
    color: colors.textDark,
    borderBottomWidth: 1,
    borderBottomColor: colors.sage,
    paddingVertical: 4,
  },
  save: {
    fontSize: 14,
    fontFamily: fonts.bodySemiBold,
    color: colors.fern,
  },
});

// ── Main screen ──

export function ProfileScreen({ navigation }: any) {
  const { user, setUser, logout } = useAuth();
  const queryClient = useQueryClient();

  const { data: profile } = useQuery({
    queryKey: ['me'],
    queryFn: getMe,
  });

  const { data: ratings } = useQuery({
    queryKey: ['myRatings'],
    queryFn: getMyRatings,
  });

  const { data: wantToTry } = useQuery({
    queryKey: ['myWantToTryDetailed'],
    queryFn: getMyWantToTryDetailed,
  });

  const updateMutation = useMutation({
    mutationFn: updateProfile,
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: ['me'] });
      setUser(updated);
    },
  });

  const saveField = (field: string) => (value: string) => {
    updateMutation.mutate({ [field]: value });
  };

  const stats = profile?.stats;

  // Sort ratings by olive rating descending
  const sortedRatings = React.useMemo(() => {
    if (!ratings) return [];
    return [...ratings].sort((a, b) => (b.oliveRating || 0) - (a.oliveRating || 0));
  }, [ratings]);

  const sections = [
    {
      key: 'beenThere',
      title: `Been There (${sortedRatings.length})`,
      data: sortedRatings,
    },
    {
      key: 'wantToTry',
      title: `Want to Try (${wantToTry?.length || 0})`,
      data: wantToTry || [],
    },
  ];

  const renderItem = ({ item, section }: any) => {
    if (section.key === 'beenThere') {
      const rating = item as FeedItem;
      return (
        <TouchableOpacity
          style={styles.ratingCard}
          onPress={() => navigation.navigate('VenueDetail', { venueId: rating.venueId })}
          activeOpacity={0.7}
        >
          <View style={styles.ratingHeader}>
            <Text style={styles.venueName}>{rating.venue?.name || 'Unknown venue'}</Text>
            {rating.oliveRating != null && <OliveRating rating={rating.oliveRating} size={14} />}
          </View>
          <View style={styles.ratingMeta}>
            <Text style={styles.ratingType}>
              {rating.type === 'martini' ? `Martini: ${rating.martiniName}` : 'Venue Overall'}
            </Text>
            <Text style={styles.date}>{formatDate(rating.createdAt)}</Text>
          </View>
          {rating.reviewText && <Text style={styles.review}>"{rating.reviewText}"</Text>}
        </TouchableOpacity>
      );
    }

    const wttItem = item as WantToTryItem;
    const venue = wttItem?.venue;
    return (
      <TouchableOpacity
        style={styles.wantToTryCard}
        onPress={() => navigation.navigate('VenueDetail', { venueId: wttItem.venueId })}
        activeOpacity={0.7}
      >
        <View style={styles.wttRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.venueName}>{venue?.name || 'Unknown venue'}</Text>
            {venue?.neighborhood ? (
              <Text style={styles.wttNeighborhood}>
                <Ionicons name="location-sharp" size={12} color={colors.textLight} /> {venue.neighborhood}
              </Text>
            ) : null}
          </View>
          <Ionicons name="bookmark" size={20} color={colors.fern} />
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <StripedBackground>
      <View style={styles.container}>
        <SectionList
          sections={sections}
          keyExtractor={(item: any, index: number) => `${item.venueId || item.id}-${index}`}
          renderItem={renderItem}
          renderSectionHeader={({ section }) => (
            <Text style={styles.sectionTitle}>{section.title}</Text>
          )}
          ListHeaderComponent={
            <View>
              {/* Identity */}
              <View style={styles.profileHeader}>
                <View style={styles.avatarLarge}>
                  <Text style={styles.avatarText}>{profile?.name?.charAt(0).toUpperCase() || '?'}</Text>
                </View>
                <EditableField
                  label=""
                  value={profile?.name || null}
                  placeholder="Your name"
                  onSave={saveField('name')}
                  centerText
                  textStyle={styles.name}
                />
                <View style={{ marginTop: 4, width: '100%', paddingHorizontal: 20 }}>
                  <EditableField
                    label=""
                    value={profile?.bio || null}
                    placeholder="+ Add a bio"
                    onSave={saveField('bio')}
                    centerText
                    textStyle={styles.bio}
                    placeholderStyle={styles.addBio}
                  />
                </View>
              </View>

              {/* Stats row */}
              <View style={styles.statsRow}>
                <View style={styles.statBox}>
                  <Text style={styles.statNumber}>{stats?.martiniCount ?? 0}</Text>
                  <Text style={styles.statLabel}>Martinis</Text>
                </View>
                <View style={styles.statDivider} />
                <View style={styles.statBox}>
                  <Text style={styles.statNumber}>{stats?.avgOliveScore?.toFixed(1) ?? '—'}</Text>
                  <Text style={styles.statLabel}>Avg Score</Text>
                </View>
                <View style={styles.statDivider} />
                <View style={styles.statBox}>
                  <Text style={styles.statNumber}>{stats?.wantToTryCount ?? 0}</Text>
                  <Text style={styles.statLabel}>Want to Try</Text>
                </View>
              </View>

              {/* Taste profile card */}
              <View style={styles.tasteCard}>
                <Text style={styles.tasteTitle}>Taste Profile</Text>
                <View style={styles.tasteGrid}>
                  <View style={styles.tasteCell}>
                    <EditableField
                      label="My Order"
                      value={profile?.martiniOrder || null}
                      placeholder="e.g., Dirty with blue cheese"
                      onSave={saveField('martiniOrder')}
                    />
                  </View>
                  <View style={styles.tasteCell}>
                    <EditableField
                      label="Strength"
                      value={profile?.strength || null}
                      placeholder="e.g., Strong"
                      onSave={saveField('strength')}
                    />
                  </View>
                  <View style={styles.tasteCell}>
                    <EditableField
                      label="City"
                      value={profile?.city || null}
                      placeholder="e.g., New York"
                      onSave={saveField('city')}
                    />
                  </View>
                  <View style={styles.tasteCell}>
                    <EditableField
                      label="Bio"
                      value={profile?.bio || null}
                      placeholder="A little about you"
                      onSave={saveField('bio')}
                    />
                  </View>
                </View>
              </View>
            </View>
          }
          ListFooterComponent={
            <TouchableOpacity style={styles.logoutBtn} onPress={logout}>
              <Text style={styles.logoutText}>Log Out</Text>
            </TouchableOpacity>
          }
          renderSectionFooter={({ section }) => {
            if (section.key === 'beenThere' && sortedRatings.length === 0) {
              return (
                <View style={styles.empty}>
                  <Text style={styles.emptyText}>No ratings yet</Text>
                </View>
              );
            }
            if (section.key === 'wantToTry' && (!wantToTry || wantToTry.length === 0)) {
              return (
                <View style={styles.empty}>
                  <Text style={styles.emptyText}>No saved spots yet</Text>
                </View>
              );
            }
            return null;
          }}
          contentContainerStyle={styles.list}
          stickySectionHeadersEnabled={false}
        />
      </View>
    </StripedBackground>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  profileHeader: {
    alignItems: 'center',
    paddingTop: 60,
    paddingBottom: 20,
    paddingHorizontal: spacing.screenPadding,
    backgroundColor: 'rgba(255,255,255,0.7)',
    borderBottomWidth: 2,
    borderBottomColor: colors.sage,
  },
  avatarLarge: {
    width: 70,
    height: 70,
    borderRadius: 35,
    backgroundColor: colors.stripeGreen,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
    borderColor: colors.sage,
    marginBottom: 10,
  },
  avatarText: {
    fontSize: 28,
    fontFamily: fonts.heading,
    color: colors.olive,
  },
  name: {
    fontSize: 32,
    fontFamily: fonts.headingItalic,
    color: colors.olive,
  },
  bio: {
    fontSize: 14,
    fontFamily: fonts.body,
    color: colors.textLight,
    marginTop: 6,
    textAlign: 'center',
  },
  addBio: {
    fontSize: 13,
    fontFamily: fonts.bodyMedium,
    color: colors.fern,
    marginTop: 6,
  },

  // Stats
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.9)',
    marginHorizontal: spacing.screenPadding,
    marginTop: spacing.sectionGap,
    borderRadius: 16,
    padding: spacing.cardPadding,
    borderWidth: 2,
    borderColor: colors.border,
  },
  statBox: {
    flex: 1,
    alignItems: 'center',
  },
  statNumber: {
    fontSize: 24,
    fontFamily: fonts.heading,
    color: colors.olive,
  },
  statLabel: {
    fontSize: 11,
    fontFamily: fonts.bodyMedium,
    color: colors.textMuted,
    letterSpacing: 0.5,
    marginTop: 2,
  },
  statDivider: {
    width: 1,
    height: 32,
    backgroundColor: colors.border,
  },

  // Taste profile
  tasteCard: {
    backgroundColor: 'rgba(255,255,255,0.9)',
    marginHorizontal: spacing.screenPadding,
    marginTop: spacing.cardGap,
    borderRadius: 16,
    padding: spacing.cardPadding,
    borderWidth: 2,
    borderColor: colors.border,
  },
  tasteTitle: {
    fontSize: 18,
    fontFamily: fonts.headingRegular,
    color: colors.olive,
    marginBottom: 16,
  },
  tasteGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 16,
  },
  tasteCell: {
    width: '46%',
  },

  // Sections
  sectionTitle: {
    fontSize: 18,
    fontFamily: fonts.headingRegular,
    color: colors.olive,
    paddingHorizontal: spacing.screenPadding,
    paddingTop: spacing.sectionGap,
    paddingBottom: 8,
  },
  list: { paddingBottom: 32 },
  ratingCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    borderRadius: 14,
    padding: spacing.cardPadding,
    marginBottom: spacing.cardGap,
    marginHorizontal: spacing.screenPadding,
    borderWidth: 2,
    borderColor: colors.border,
  },
  ratingHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  venueName: { fontSize: 18, fontFamily: fonts.headingRegular, color: colors.olive },
  ratingMeta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  ratingType: { fontSize: 13, color: colors.fern, fontFamily: fonts.bodyMedium },
  date: { fontSize: 12, color: colors.textMuted, fontFamily: fonts.body },
  review: {
    fontSize: 13,
    color: colors.textMedium,
    fontFamily: fonts.body,
    fontStyle: 'italic',
    marginTop: 8,
  },
  wantToTryCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.85)',
    borderRadius: 14,
    padding: spacing.cardPadding,
    marginBottom: spacing.cardGap,
    marginHorizontal: spacing.screenPadding,
    borderWidth: 2,
    borderColor: colors.sage,
    borderStyle: 'solid' as any,
  },
  wttRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  wttNeighborhood: {
    fontSize: 13,
    color: colors.textLight,
    fontFamily: fonts.body,
    opacity: 0.6,
    marginTop: 2,
  },
  empty: { alignItems: 'center', paddingTop: 20, paddingBottom: 10 },
  emptyText: { color: colors.textMuted, fontSize: 14, fontFamily: fonts.body },
  logoutBtn: {
    margin: spacing.screenPadding,
    padding: 14,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: colors.border,
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.7)',
  },
  logoutText: { color: colors.coral, fontFamily: fonts.bodySemiBold, fontSize: 16 },
});
