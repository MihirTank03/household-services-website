"""
Database initialization script for HomeServe platform with 10 professionals and 10 customers.
Creates tables and seeds default admin user and sample data.

Usage:
    python init_db.py
"""
import os
import sys
from datetime import datetime, timedelta, time
from app import create_app, db
from app.models import User, Professional, Service, Booking, Review, Notification

def init_database():
    """Initialize database with tables and seed data"""
    app = create_app(os.getenv('FLASK_ENV', 'development'))
    
    with app.app_context():
        # Drop all tables and recreate (only for development)
        print("🔄 Dropping existing tables...")
        db.drop_all()
        
        # Create all tables
        print("📦 Creating database tables...")
        db.create_all()
        print("✅ Tables created successfully!")
        
        # Create default admin user
        print("\n👤 Creating admin user...")
        admin_user = User(
            username='admin',
            email='admin@homeserve.local',
            phone='+91-9999999999',
            role='admin',
            is_active=True
        )
        admin_user.set_password('Admin@123')  # Default admin password
        db.session.add(admin_user)
        db.session.commit()
        print(f"✅ Admin user created!")
        print(f"   📧 Email: admin@homeserve.local")
        print(f"   🔑 Password: Admin@123")
        
        # Create sample customer users
        print("\n👥 Creating sample customer users...")
        customer_data = [
            ('rajesh_kumar', 'rajesh@example.com', '+91-9876543210', 'Rajesh Kumar'),
            ('sneha_desai', 'sneha@example.com', '+91-9876543211', 'Sneha Desai'),
            ('amit_singh', 'amit@example.com', '+91-9876543212', 'Amit Singh'),
            ('priya_sharma', 'priya@example.com', '+91-9876543213', 'Priya Sharma'),
            ('vikram_rao', 'vikram@example.com', '+91-9876543214', 'Vikram Rao'),
            ('ananya_iyer', 'ananya@example.com', '+91-9876543215', 'Ananya Iyer'),
            ('rahul_gupta', 'rahul@example.com', '+91-9876543216', 'Rahul Gupta'),
            ('kavita_reddy', 'kavita@example.com', '+91-9876543217', 'Kavita Reddy'),
            ('arjun_malhotra', 'arjun@example.com', '+91-9876543218', 'Arjun Malhotra'),
            ('neha_kapoor', 'neha@example.com', '+91-9876543219', 'Neha Kapoor'),
        ]
        
        for username, email, phone, name in customer_data:
            customer = User(
                username=username,
                email=email,
                phone=phone,
                role='customer',
                is_active=True
            )
            customer.set_password('Password@123')
            db.session.add(customer)
        db.session.commit()
        print(f"✅ Created {len(customer_data)} sample customers")
        
        # Create sample professionals
        print("\n🔧 Creating sample professionals...")
        professional_data = [
            ('sarah_johnson', 'sarah@pro.com', '+91-9876543220', 'Cleaning', 4.9, 342),
            ('michael_chen', 'michael@pro.com', '+91-9876543221', 'Plumbing', 4.7, 201),
            ('priya_patel', 'priya@pro.com', '+91-9876543222', 'Electrical', 4.8, 278),
            ('david_wilson', 'david@pro.com', '+91-9876543223', 'Carpentry', 4.6, 156),
            ('emily_brown', 'emily@pro.com', '+91-9876543224', 'Painting', 4.5, 189),
            ('james_miller', 'james@pro.com', '+91-9876543225', 'HVAC', 4.8, 223),
            ('anita_desai', 'anita@pro.com', '+91-9876543226', 'Beauty', 4.9, 412),
            ('robert_taylor', 'robert@pro.com', '+91-9876543227', 'Pest Control', 4.4, 134),
            ('lisa_anderson', 'lisa@pro.com', '+91-9876543228', 'Cleaning', 4.7, 267),
            ('john_davis', 'john@pro.com', '+91-9876543229', 'Plumbing', 4.6, 178),
        ]
        
        for username, email, phone, category, rating, jobs in professional_data:
            prof_user = User(
                username=username,
                email=email,
                phone=phone,
                role='professional',
                is_active=True
            )
            prof_user.set_password('Password@123')
            db.session.add(prof_user)
            db.session.flush()
            
            professional = Professional(
                user_id=prof_user.id,
                service_category=category,
                rating=rating,
                total_jobs=jobs,
                hourly_rate=int(rating * 100),  # Price based on rating
                verified=True,
                experience_years=int(rating),
                documents='uploads/resumes/sample_resume.pdf',
                bio=f"Experienced {category} professional with {int(rating)} years of experience."
            )
            db.session.add(professional)
        
        db.session.commit()
        print(f"✅ Created {len(professional_data)} sample professionals")
        
        # Create sample services
        print("\n🛠️  Creating sample services...")
        services_data = [
            ('Professional Home Cleaning', 'Cleaning', 499, 120, 'Professional home cleaning with eco-friendly products'),
            ('Plumbing Repair', 'Plumbing', 599, 90, 'Quick and efficient plumbing repairs and maintenance'),
            ('Electrical Work', 'Electrical', 699, 120, 'Professional electrical setup and repairs'),
            ('Carpentry Services', 'Carpentry', 799, 180, 'Custom carpentry and furniture making services'),
            ('Wall Painting', 'Painting', 299, 240, 'Interior and exterior wall painting services'),
            ('AC Repair & Service', 'HVAC', 899, 60, 'Air conditioning repair and regular maintenance'),
            ('Beauty & Salon', 'Beauty', 399, 60, 'At-home beauty services including haircut and styling'),
            ('Pest Control', 'Pest Control', 599, 90, 'Professional pest control and fumigation services'),
        ]
        
        for name, category, price, duration, description in services_data:
            service = Service(
                name=name,
                category=category,
                base_price=price,
                duration_minutes=duration,
                description=description,
                is_active=True
            )
            db.session.add(service)
        
        db.session.commit()
        print(f"✅ Created {len(services_data)} sample services")
        
        # Create sample bookings
        print("\n📅 Creating sample bookings...")
        customers = User.query.filter_by(role='customer').all()
        professionals = Professional.query.all()
        services = Service.query.all()
        
        if customers and professionals and services:
            for i, customer in enumerate(customers[:5]):
                for j in range(2):
                    booking = Booking(
                        customer_id=customer.id,
                        professional_id=professionals[j % len(professionals)].id,
                        service_id=services[j % len(services)].id,
                        booking_date=datetime.now().date() + timedelta(days=i+j+1),
                        booking_time=time(10 + (j % 5), 0),  # Varies between 10 AM and 2 PM
                        status='confirmed' if (i+j) % 2 == 0 else 'completed',
                        address=f'{100 + i*10} Main Street, Area {i+1}, City',
                        price=services[j % len(services)].base_price,
                        created_at=datetime.now() - timedelta(days=i+j)
                    )
                    db.session.add(booking)
            
            db.session.commit()
            print(f"✅ Created sample bookings")
        
        # Create sample reviews
        print("\n⭐ Creating sample reviews...")
        completed_bookings = Booking.query.filter_by(status='completed').all()
        
        review_texts = [
            'Excellent service! Very professional and punctual.',
            'Great work. Would definitely hire again.',
            'Very satisfied with the quality of work.',
            'Highly recommended. Best service provider!',
            'Good pricing and very tidy work.',
            'Professional attitude and very skillful.'
        ]
        
        for i, booking in enumerate(completed_bookings):
            review = Review(
                booking_id=booking.id,
                customer_id=booking.customer_id,
                professional_id=booking.professional_id,
                rating=4 + (i % 2),  # 4 or 5 star ratings
                comment=review_texts[i % len(review_texts)]
            )
            db.session.add(review)
        
        db.session.commit()
        print(f"✅ Created sample reviews")
        
        print("\n" + "="*60)
        print("🎉 DATABASE INITIALIZATION COMPLETE!")
        print("="*60)
        print("\n📊 Database Summary:")
        print(f"   Users: {User.query.count()}")
        print(f"   Professionals: {Professional.query.count()}")
        print(f"   Services: {Service.query.count()}")
        print(f"   Bookings: {Booking.query.count()}")
        print(f"   Reviews: {Review.query.count()}")
        print("\n🔐 DEFAULT ADMIN CREDENTIALS:")
        print("   Email: admin@homeserve.local")
        print("   Password: Admin@123")
        print("\n🔐 USER PASSWORD (for all sample users):")
        print("   Password: Password@123")
        print("\n⚠️  IMPORTANT: Change these passwords in production!")
        print("="*60)

if __name__ == '__main__':
    init_database()
