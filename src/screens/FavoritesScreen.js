import React, { useState, useEffect, useCallback } from 'react';
import { View, StyleSheet, Dimensions, RefreshControl } from 'react-native';
import { Text, useTheme, IconButton } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Image as ExpoImage } from 'expo-image';
import { FlatList, TouchableOpacity } from 'react-native-gesture-handler';
import { getFavorites, removeFromFavorites } from '../services/favorites';
import { auth } from '../config/firebase';

const { width } = Dimensions.get('window');
const COLUMN_WIDTH = width / 2 - 24;

export default function FavoritesScreen({ navigation }) {
  const theme = useTheme();
  const [favorites, setFavorites] = useState([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const loadFavorites = async () => {
    if (!auth.currentUser) {
      setFavorites([]);
      return;
    }

    setLoading(true);
    try {
      const favoritedImages = await getFavorites();
      const processedImages = favoritedImages.map(image => {
        const aspectRatio = 1; // Default to square if height/width not available
        return {
          ...image,
          width: COLUMN_WIDTH,
          height: COLUMN_WIDTH * aspectRatio,
        };
      });
      setFavorites(processedImages);
    } catch (error) {
      console.error('Error loading favorites:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadFavorites();
  }, []);

  const handleRefresh = useCallback(() => {
    setRefreshing(true);
    loadFavorites();
  }, []);

  const handleRemoveFavorite = async (imageId) => {
    try {
      await removeFromFavorites(imageId);
      setFavorites(prev => prev.filter(fav => fav.id !== imageId));
    } catch (error) {
      console.error('Error removing favorite:', error);
    }
  };

  const renderImage = useCallback(({ item }) => {
    return (
      <TouchableOpacity
        style={styles.imageContainer}
        onPress={() => navigation.navigate('ImageDetail', { image: item })}
        activeOpacity={0.8}
      >
        <ExpoImage
          source={{ uri: item.thumb }}
          style={[styles.image, { height: item.height }]}
          contentFit="cover"
          transition={200}
        />
        <View style={styles.imageOverlay}>
          <View style={styles.photographerInfo}>
            <ExpoImage
              source={{ uri: item.user.profileImage }}
              style={styles.profileImage}
              contentFit="cover"
              transition={200}
            />
            <Text variant="bodySmall" style={styles.photographerName}>
              {item.user.name}
            </Text>
          </View>
          <IconButton
            icon="heart"
            size={20}
            iconColor={theme.colors.error}
            onPress={() => handleRemoveFavorite(item.id)}
            style={styles.favoriteButton}
          />
        </View>
      </TouchableOpacity>
    );
  }, [theme]);

  const renderEmpty = useCallback(() => {
    if (loading) {
      return (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyText}>Loading favorites...</Text>
        </View>
      );
    }

    if (!auth.currentUser) {
      return (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyText}>Please login to view your favorites</Text>
        </View>
      );
    }

    return (
      <View style={styles.emptyContainer}>
        <Text style={styles.emptyText}>No favorites yet</Text>
        <Text style={[styles.emptyText, { marginTop: 8, opacity: 0.7 }]}>
          Images you favorite will appear here
        </Text>
      </View>
    );
  }, [loading]);

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <View style={styles.header}>
        <Text variant="headlineMedium" style={styles.title}>
          Favorites
        </Text>
      </View>

      <FlatList
        data={favorites}
        renderItem={renderImage}
        keyExtractor={item => item.id}
        numColumns={2}
        contentContainerStyle={[
          styles.gridContainer,
          favorites.length === 0 && styles.emptyList
        ]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor={theme.colors.primary}
          />
        }
        ListEmptyComponent={renderEmpty}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  title: {
    color: '#FFFFFF',
    fontWeight: 'bold',
  },
  gridContainer: {
    padding: 16,
    gap: 16,
  },
  emptyList: {
    flexGrow: 1,
  },
  imageContainer: {
    flex: 1,
    marginHorizontal: 8,
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: '#26282B',
  },
  image: {
    width: COLUMN_WIDTH,
    backgroundColor: '#26282B',
  },
  imageOverlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: 8,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  photographerInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  profileImage: {
    width: 24,
    height: 24,
    borderRadius: 12,
    marginRight: 8,
  },
  photographerName: {
    color: '#FFFFFF',
    flex: 1,
  },
  favoriteButton: {
    margin: 0,
  },
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
    paddingVertical: 64,
  },
  emptyText: {
    color: '#FFFFFF',
    textAlign: 'center',
    fontSize: 16,
  },
});
