using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using Microsoft.Xna.Framework.Graphics;
using Microsoft.Xna.Framework;
using Microsoft.Xna.Framework.Content;

namespace Hackathon.Utility
{
    class Animation
    {
        private ContentManager Content;

        private List<string> TexturePath;
        private List<int> Order;
        private List<Texture2D> Textures;

        private int OneFrameDuration;
        private int CurrentTime;
        public int TotalAnimationDuration { get; set; }

        // Sprite effect that should be used when drawing this animation
        public SpriteEffects SpriteEffect;

        // Determines whether or not animation should repeat
        private bool Repeat;

        // if Repeat is false, animation is done until finished
        private bool Finished;

        // Position of the current animation
        public Vector2 Position;

        // Size of the current animation
        public Rectangle Size;

        public Animation(ContentManager Content, string Path, List<string> TexturePath, List<int> Order, int TotalAnimationDuration, bool Repeat = false)
        {
            this.Order = Order;
            this.TexturePath = TexturePath;
            this.Content = Content;
            LoadContent(Path);

            this.TotalAnimationDuration = TotalAnimationDuration;
            this.OneFrameDuration = TotalAnimationDuration / TotalFrames;
            this.Repeat = Repeat;
        }

        private void LoadContent(string Path)
        {
            Textures = new List<Texture2D>();
            for (int i = 0; i < TexturePath.Count; i++)
            {
                Textures.Add(Content.Load<Texture2D>(Path + TexturePath[i]));
            }
        }

        private int GetCurrentTextureToDraw()
        {
            if (Finished && Repeat == false) return Order[TotalFrames - 1];

            int currentTexture;

            if (OneFrameDuration == 0)
            {
                currentTexture = 0;
            }
            else
            {
                currentTexture = CurrentTime / OneFrameDuration;
                if (CurrentTime > 0 && CurrentTime % OneFrameDuration == 0) currentTexture++;

                if (currentTexture >= TotalFrames)
                {
                    currentTexture %= TotalFrames;
                }
            }

            // If animation is finished and shouldn't repeat then draw last frame
            if (Repeat == false && Finished)
            {
                currentTexture = TotalFrames - 1;
            }

            return Order[currentTexture];
        }


        public void Draw(GameTime gameTime, SpriteBatch spriteBatch)
        {
            int currentTextureToDraw = GetCurrentTextureToDraw();

            Size = Textures[currentTextureToDraw].Bounds;
            spriteBatch.Draw(Textures[currentTextureToDraw], Position, Size, Color.White,
                0.0f, Vector2.Zero, 1.0f, SpriteEffect, 0);

            CurrentTime += gameTime.ElapsedGameTime.Milliseconds;
            if (CurrentTime >= TotalAnimationDuration)
            {
                CurrentTime %= TotalAnimationDuration;
                Finished = true;
            }
        }

        public void Restart()
        {
            Finished = false;
            CurrentTime = 0;
        }

        public int TotalFrames
        {
            get { return Order.Count; }
        }
    }
}
