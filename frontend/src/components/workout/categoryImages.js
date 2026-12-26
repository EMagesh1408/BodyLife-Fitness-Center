import chestImg from '../../assets/workouts/chest.jpg';
import backImg from '../../assets/workouts/back.jpg';
import shouldersImg from '../../assets/workouts/shoulders.jpg';
import bicepsImg from '../../assets/workouts/biceps.jpg';
import tricepsImg from '../../assets/workouts/triceps.jpg';
import legsImg from '../../assets/workouts/legs.jpg';
import absImg from '../../assets/workouts/abs.jpg';
import cardioImg from '../../assets/workouts/cardio.jpg';

/** Perfect workout photos per muscle group — used on cards, row thumbnails and the how-to guide. */
export const CATEGORY_IMAGES = {
  chest: chestImg, back: backImg, shoulders: shouldersImg, biceps: bicepsImg,
  triceps: tricepsImg, legs: legsImg, abs: absImg, cardio: cardioImg,
};

export const categoryImage = (categoryName = '') => CATEGORY_IMAGES[String(categoryName).toLowerCase()] || chestImg;
