using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using Microsoft.Xna.Framework;
using Microsoft.Xna.Framework.Graphics;

namespace Hackathon.Utility
{
    class AnimatedSprite
    {
        #region Attributes

        public Texture2D t2dTexture;

        float fFrameRate = 0.02f;
        float fElapsed = 0.0f;

        public int iFrameOffsetX = 0;
        public int iFrameOffsetY = 0;
        int iFrameWidth = 32;
        int iFrameHeight = 32;

        public int iFrameCount = 1;
        int iCurrentFrame = 0;
        int iScreenX = 0;
        int iScreenY = 0;

        bool bAnimating = true;

        #endregion

        public AnimatedSprite(
              Texture2D texture,
              int FrameOffsetX,
              int FrameOffsetY,
              int FrameWidth,
              int FrameHeight,
              int FrameCount)
        {
            t2dTexture = texture;
            iFrameOffsetX = FrameOffsetX;
            iFrameOffsetY = FrameOffsetY;
            iFrameWidth = FrameWidth;
            iFrameHeight = FrameHeight;
            iFrameCount = FrameCount;
        }

        public Rectangle GetSourceRect()
        {
            return new Rectangle(
            iFrameOffsetX + (iFrameWidth * iCurrentFrame),
            iFrameOffsetY,
            iFrameWidth,
            iFrameHeight);
        }

        #region XNA Methods

        public void Update(GameTime gametime)
        {
            if (bAnimating)
            {
                // Accumulate elapsed time...
                fElapsed += (float)gametime.ElapsedGameTime.TotalSeconds;

                // Until it passes our frame length
                if (fElapsed > fFrameRate)
                {
                    // Increment the current frame, wrapping back to 0 at iFrameCount
                    iCurrentFrame = (iCurrentFrame + 1) % iFrameCount;

                    // Reset the elapsed frame time.
                    fElapsed = 0.0f;
                }
            }
        }

        public void Draw(
              SpriteBatch spriteBatch,
              int XOffset,
              int YOffset,
              bool NeedBeginEnd,
              float Rotation,
              Vector2 origin)
        {
            if (NeedBeginEnd)
                spriteBatch.Begin();

            spriteBatch.Draw(
                t2dTexture,
                new Rectangle(
                  iScreenX + XOffset,
                  iScreenY + YOffset,
                  iFrameWidth,
                  iFrameHeight),
                GetSourceRect(),
                Color.White,
                Rotation,
                origin,
                SpriteEffects.None, 0f);

            if (NeedBeginEnd)
                spriteBatch.End();
        }

        public void Draw(
              SpriteBatch spriteBatch,
              int XOffset,
              int YOffset,
              bool NeedBeginEnd)
        {
            Draw(spriteBatch, XOffset, YOffset, NeedBeginEnd, 0, new Vector2(0,0));
        }

        public void Draw(SpriteBatch spriteBatch, int XOffset, int YOffset)
        {
            Draw(spriteBatch, XOffset, YOffset, true);
        }

        #endregion

        #region Properties

        public int X
        {
            get { return iScreenX; }
            set { iScreenX = value; }
        }

        public int Y
        {
            get { return iScreenY; }
            set { iScreenY = value; }
        }

        public int Frame
        {
            get { return iCurrentFrame; }
            set { iCurrentFrame = (int)MathHelper.Clamp(value, 0, iFrameCount); }
        }

        public float FrameLength
        {
            get { return fFrameRate; }
            set { fFrameRate = (float)Math.Max(value, 0f); }
        }

        public bool IsAnimating
        {
            get { return bAnimating; }
            set { bAnimating = value; }
        }

        #endregion
    }
}
