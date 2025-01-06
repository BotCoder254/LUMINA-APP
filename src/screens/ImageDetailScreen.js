import React, { useState, useEffect } from 'react';
import { View, StyleSheet, ScrollView, Share, ActivityIndicator, TouchableOpacity } from 'react-native';
import { Text, useTheme, Snackbar } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Image as ExpoImage } from 'expo-image';
import * as FileSystem from 'expo-file-system';
import * as MediaLibrary from 'expo-media-library';
import { ArrowLeft, Heart, Download, Share2 } from 'react-native-feather';
import { addToFavorites, removeFromFavorites, checkIsFavorite } from '../services/favorites';
import { auth } from '../config/firebase';

export default function ImageDetailScreen({ route, navigation }) {
  const { image } = route.params;
  const theme = useTheme();
  const [isFavorite, setIsFavorite] = useState(false);
  const [downloadProgress, setDownloadProgress] = useState(null);
  const [snackbarVisible, setSnackbarVisible] = useState(false);
  const [snackbarMessage, setSnackbarMessage] = useState('');
  const [imageError, setImageError] = useState(false);

  useEffect(() => {
    if (auth.currentUser) {
      checkIsFavorite(image.id).then(setIsFavorite);
    }
  }, [image.id]);

  const showSnackbar = (message) => {
    setSnackbarMessage(message);
    setSnackbarVisible(true);
  };

  const handleDownload = async () => {
    try {
      const { status } = await MediaLibrary.requestPermissionsAsync();
      if (status !== 'granted') {
        showSnackbar('Sorry, we need media library permissions to download images.');
        return;
      }

      setDownloadProgress(0);
      
      const callback = (downloadProgress) => {
        const progress = downloadProgress.totalBytesWritten / downloadProgress.totalBytesExpectedToWrite;
        setDownloadProgress(progress);
      };

      const downloadResumable = FileSystem.createDownloadResumable(
        image.url,
        FileSystem.documentDirectory + image.id + '.jpg',
        {},
        callback
      );

      const { uri } = await downloadResumable.downloadAsync();
      const asset = await MediaLibrary.createAssetAsync(uri);
      await MediaLibrary.createAlbumAsync('Community Hub', asset, false);
      
      setDownloadProgress(null);
      showSnackbar('Image saved to gallery!');
    } catch (error) {
      console.error('Error downloading image:', error);
      showSnackbar('Failed to download image');
      setDownloadProgress(null);
    }
  };

  const handleShare = async () => {
    try {
      await Share.share({
        url: image.url,
        message: `Check out this photo by ${image.user.name} on Community Hub!`,
      });
    } catch (error) {
      console.error('Error sharing image:', error);
      showSnackbar('Failed to share image');
    }
  };

  const toggleFavorite = async () => {
    if (!auth.currentUser) {
      showSnackbar('Please login to add favorites');
      return;
    }

    try {
      if (isFavorite) {
        await removeFromFavorites(image.id);
        showSnackbar('Removed from favorites');
      } else {
        await addToFavorites(image);
        showSnackbar('Added to favorites');
      }
      setIsFavorite(!isFavorite);
    } catch (error) {
      console.error('Error toggling favorite:', error);
      showSnackbar('Failed to update favorites');
    }
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.iconButton}
          onPress={() => navigation.goBack()}
        >
          <ArrowLeft
            stroke={theme.colors.onSurface}
            width={24}
            height={24}
          />
        </TouchableOpacity>
        <View style={styles.headerActions}>
          <TouchableOpacity
            style={styles.iconButton}
            onPress={toggleFavorite}
          >
            <Heart
              stroke={theme.colors.onSurface}
              fill={isFavorite ? theme.colors.error : 'none'}
              width={24}
              height={24}
            />
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.iconButton}
            onPress={handleDownload}
            disabled={downloadProgress !== null}
          >
            <Download
              stroke={theme.colors.onSurface}
              width={24}
              height={24}
            />
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.iconButton}
            onPress={handleShare}
          >
            <Share2
              stroke={theme.colors.onSurface}
              width={24}
              height={24}
            />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView 
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <TouchableOpacity
          activeOpacity={0.9}
          onPress={() => setImageError(false)}
        >
          <ExpoImage
            source={{ uri: image.url }}
            style={styles.image}
            contentFit="cover"
            transition={200}
            onError={() => setImageError(true)}
          />

          {downloadProgress !== null && (
            <View style={styles.downloadProgress}>
              <ActivityIndicator color={theme.colors.primary} size="large" />
              <Text style={styles.downloadText}>
                {Math.round(downloadProgress * 100)}%
              </Text>
            </View>
          )}

          {imageError && (
            <View style={[styles.downloadProgress, { backgroundColor: 'rgba(0, 0, 0, 0.8)' }]}>
              <Text style={styles.errorText}>Failed to load image</Text>
              <Text style={styles.retryText}>Tap to retry</Text>
            </View>
          )}
        </TouchableOpacity>

        <View style={styles.photographerInfo}>
          <ExpoImage
            source={{ uri: image.user.profileImage }}
            style={styles.profileImage}
            contentFit="cover"
            transition={200}
          />
          <View style={styles.photographerDetails}>
            <Text variant="titleMedium" style={{ color: theme.colors.onSurface }}>
              {image.user.name}
            </Text>
            <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
              @{image.user.username}
            </Text>
          </View>
        </View>

        {image.description && (
          <Text variant="bodyMedium" style={[styles.description, { color: theme.colors.onSurface }]}>
            {image.description}
          </Text>
        )}
      </ScrollView>

      <Snackbar
        visible={snackbarVisible}
        onDismiss={() => setSnackbarVisible(false)}
        duration={2000}
        style={styles.snackbar}
      >
        {snackbarMessage}
      </Snackbar>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 4,
  },
  headerActions: {
    flexDirection: 'row',
  },
  iconButton: {
    padding: 8,
  },
  content: {
    padding: 16,
  },
  image: {
    width: '100%',
    height: 400,
    borderRadius: 12,
  },
  photographerInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 16,
  },
  profileImage: {
    width: 48,
    height: 48,
    borderRadius: 24,
  },
  photographerDetails: {
    marginLeft: 12,
  },
  description: {
    marginTop: 16,
  },
  downloadProgress: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  downloadText: {
    color: '#FFFFFF',
    marginTop: 8,
  },
  errorText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
  retryText: {
    color: '#FFFFFF',
    opacity: 0.7,
    marginTop: 8,
  },
  snackbar: {
    marginBottom: 16,
  },
});
