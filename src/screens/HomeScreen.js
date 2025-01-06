import React, { useState, useCallback, useEffect } from 'react';
import { View, StyleSheet, Dimensions, ActivityIndicator, TouchableOpacity } from 'react-native';
import { Text, useTheme, Searchbar } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Image as ExpoImage } from 'expo-image';
import { FlatList } from 'react-native-gesture-handler';
import { Heart } from 'react-native-feather';
import { getPhotos, searchPhotos } from '../services/unsplash';
import { debounce } from 'lodash';

const { width } = Dimensions.get('window');
const COLUMN_WIDTH = width / 2 - 24;

export default function HomeScreen({ navigation }) {
  const theme = useTheme();
  const [images, setImages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [page, setPage] = useState(1);
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [error, setError] = useState('');
  const [hasMore, setHasMore] = useState(true);

  const loadImages = async (pageNum = 1, shouldRefresh = false) => {
    if (loading || (!hasMore && !shouldRefresh)) return;
    
    setLoading(true);
    setError('');
    
    try {
      const newPhotos = searchQuery
        ? await searchPhotos(searchQuery, pageNum)
        : await getPhotos(pageNum);

      const processedPhotos = newPhotos.map(photo => {
        const aspectRatio = photo.height / photo.width;
        return {
          ...photo,
          width: COLUMN_WIDTH,
          height: COLUMN_WIDTH * aspectRatio,
        };
      });
      
      if (shouldRefresh) {
        setImages(processedPhotos);
      } else {
        setImages(prev => [...prev, ...processedPhotos]);
      }
      
      setHasMore(processedPhotos.length > 0);
      setPage(pageNum);
    } catch (error) {
      console.error('Error loading images:', error);
      setError('Failed to load images. Pull down to refresh.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const debouncedSearch = useCallback(
    debounce((query) => {
      setPage(1);
      setHasMore(true);
      loadImages(1, true);
    }, 500),
    []
  );

  useEffect(() => {
    loadImages();
  }, []);

  const handleSearch = (query) => {
    setSearchQuery(query);
    setIsSearching(!!query);
    debouncedSearch(query);
  };

  const handleRefresh = useCallback(() => {
    setRefreshing(true);
    setHasMore(true);
    loadImages(1, true);
  }, [searchQuery]);

  const handleLoadMore = useCallback(() => {
    if (!loading && hasMore) {
      loadImages(page + 1);
    }
  }, [page, loading, hasMore, searchQuery]);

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
          placeholder={item.blur_hash}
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
        </View>
      </TouchableOpacity>
    );
  }, []);

  const renderFooter = useCallback(() => {
    if (!loading) return null;
    return (
      <View style={styles.loader}>
        <ActivityIndicator color={theme.colors.primary} size="small" />
      </View>
    );
  }, [loading, theme]);

  const renderEmpty = useCallback(() => {
    if (loading && page === 1) {
      return (
        <View style={styles.emptyContainer}>
          <ActivityIndicator color={theme.colors.primary} size="large" />
          <Text style={styles.emptyText}>Loading images...</Text>
        </View>
      );
    }

    if (error) {
      return (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyText}>{error}</Text>
        </View>
      );
    }

    if (isSearching && images.length === 0) {
      return (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyText}>No images found for "{searchQuery}"</Text>
        </View>
      );
    }

    return null;
  }, [loading, error, isSearching, searchQuery, images.length, page]);

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <View style={styles.header}>
        <Text variant="headlineMedium" style={styles.title}>
          {isSearching ? 'Search Results' : 'Discover'}
        </Text>
        <TouchableOpacity
          style={styles.iconButton}
          onPress={() => navigation.navigate('Favorites')}
        >
          <Heart
            stroke={theme.colors.onSurface}
            width={24}
            height={24}
          />
        </TouchableOpacity>
      </View>

      <Searchbar
        placeholder="Search images..."
        onChangeText={handleSearch}
        value={searchQuery}
        style={styles.searchBar}
        inputStyle={{ color: theme.colors.onSurface }}
        iconColor={theme.colors.onSurface}
        placeholderTextColor={theme.colors.onSurfaceDisabled}
        elevation={0}
      />

      <FlatList
        data={images}
        renderItem={renderImage}
        keyExtractor={item => item.id}
        numColumns={2}
        contentContainerStyle={[
          styles.gridContainer,
          images.length === 0 && styles.emptyList
        ]}
        showsVerticalScrollIndicator={false}
        onRefresh={handleRefresh}
        refreshing={refreshing}
        onEndReached={handleLoadMore}
        onEndReachedThreshold={0.5}
        ListFooterComponent={renderFooter}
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
  searchBar: {
    marginHorizontal: 16,
    marginBottom: 8,
    backgroundColor: '#26282B',
    borderRadius: 12,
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
  },
  photographerInfo: {
    flexDirection: 'row',
    alignItems: 'center',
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
  loader: {
    paddingVertical: 20,
    alignItems: 'center',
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
    marginTop: 16,
    opacity: 0.7,
  },
  iconButton: {
    padding: 8,
  },
});
