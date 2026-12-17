// Platform files opt into a native host; other targets preserve the RN controls.
export {
  MoviePrimaryActionFallback as MoviePrimaryAction,
  MovieLibraryActionFallback as MovieLibraryAction,
} from './MovieHeroActionFallback';
