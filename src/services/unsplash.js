import axios from 'axios';

const UNSPLASH_ACCESS_KEY = '0eirSTo9yD28YFYIhS-3fCTh6yhanBqyuCbHzqOdUAI';

const unsplash = axios.create({
  baseURL: 'https://api.unsplash.com',
  headers: {
    Authorization: `Client-ID ${UNSPLASH_ACCESS_KEY}`,
  },
});

const processPhotos = (photos) => {
  return photos.map(photo => ({
    id: photo.id,
    url: photo.urls.regular,
    thumb: photo.urls.thumb,
    width: photo.width,
    height: photo.height,
    description: photo.description || photo.alt_description,
    user: {
      name: photo.user.name,
      username: photo.user.username,
      profileImage: photo.user.profile_image.medium,
    },
  }));
};

export const getPhotos = async (page = 1, perPage = 20) => {
  try {
    const response = await unsplash.get('/photos', {
      params: {
        page,
        per_page: perPage,
        order_by: 'popular',
      },
    });
    
    return processPhotos(response.data);
  } catch (error) {
    console.error('Error fetching photos:', error);
    return [];
  }
};

export const searchPhotos = async (query, page = 1, perPage = 20) => {
  try {
    const response = await unsplash.get('/search/photos', {
      params: {
        query,
        page,
        per_page: perPage,
      },
    });
    
    return processPhotos(response.data.results);
  } catch (error) {
    console.error('Error searching photos:', error);
    return [];
  }
};
