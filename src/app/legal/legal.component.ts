import { CommonModule } from '@angular/common';
import { Component, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { AuthService } from '../auth/auth.service';

type LegalKind = 'privacy' | 'terms';

interface LegalSection {
  heading: string;
  body: string[];
}

interface LegalContent {
  eyebrow: string;
  title: string;
  intro: string;
  sections: LegalSection[];
}

const LEGAL_CONTENT: Record<LegalKind, LegalContent> = {
  privacy: {
    eyebrow: 'Vos données',
    title: 'Politique de confidentialité',
    intro: 'Driveo collecte uniquement les informations nécessaires au bon fonctionnement des réservations et de la mise en relation entre clients et agences partenaires.',
    sections: [
      {
        heading: 'Données collectées',
        body: [
          'Compte utilisateur : nom complet, adresse email, rôle et mot de passe chiffré.',
          'Réservations : dates, véhicule, agence, statut et informations du conducteur (prénom, nom, âge, CIN, téléphone et email).',
          'Activité sur la plateforme : favoris, notifications et avis laissés sur les véhicules ou les agences.'
        ]
      },
      {
        heading: 'Utilisation des données',
        body: [
          'Les données servent à créer et suivre vos réservations, transmettre la demande à l\'agence concernée et vous informer de son évolution.',
          'Elles permettent également de sécuriser les comptes et d\'améliorer le service.',
          'Driveo ne vend aucune donnée personnelle.'
        ]
      },
      {
        heading: 'Partage avec les agences',
        body: [
          'Lors d\'une demande de réservation, l\'agence choisie reçoit les informations nécessaires pour étudier la demande et préparer la location.',
          'Les informations du conducteur sont visibles par l\'agence concernée et par l\'administrateur de la plateforme, en lecture seule pour ce dernier.'
        ]
      },
      {
        heading: 'Conservation et droits',
        body: [
          'Les données sont conservées pendant la durée d\'activité du compte et la période nécessaire au suivi des réservations.',
          'Vous pouvez demander l\'accès, la rectification ou la suppression de vos informations en écrivant à contact@driveo.tn.'
        ]
      }
    ]
  },
  terms: {
    eyebrow: 'Cadre d\'utilisation',
    title: 'Conditions générales d\'utilisation',
    intro: 'Les présentes conditions encadrent l\'utilisation de Driveo, plateforme de mise en relation entre clients et agences de location de véhicules en Tunisie.',
    sections: [
      {
        heading: 'Rôle de Driveo',
        body: [
          'Driveo met en relation des clients et des agences de location partenaires. Les véhicules sont proposés et gérés par les agences.',
          'Une réservation effectuée sur la plateforme est une demande : l\'agence la confirme, la refuse ou l\'annule en indiquant un motif.'
        ]
      },
      {
        heading: 'Réservation et informations du conducteur',
        body: [
          'Le client s\'engage à fournir des informations exactes et à jour concernant le conducteur.',
          'Aucun paiement n\'est effectué en ligne sur Driveo. Les modalités de location sont convenues directement avec l\'agence.'
        ]
      },
      {
        heading: 'Annulation et suivi',
        body: [
          'L\'agence peut annuler une réservation en précisant un motif, notamment en cas d\'indisponibilité du véhicule.',
          'Le client reçoit une notification à chaque changement de statut de sa réservation.',
          'Une fois la location terminée, l\'agence peut marquer la réservation comme terminée et le client peut laisser un avis.'
        ]
      },
      {
        heading: 'Responsabilités',
        body: [
          'L\'agence est responsable de l\'état du véhicule, de sa disponibilité et du respect des conditions de location.',
          'Le client est responsable de l\'exactitude de sa demande et du respect des engagements pris auprès de l\'agence.',
          'Driveo met en œuvre les moyens nécessaires pour assurer la disponibilité et la sécurité de la plateforme, sans garantir l\'absence totale d\'interruption.'
        ]
      },
      {
        heading: 'Contact',
        body: [
          'Pour toute question relative à ces conditions, écrivez à contact@driveo.tn.'
        ]
      }
    ]
  }
};

@Component({
  selector: 'app-legal',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './legal.component.html',
  styleUrl: './legal.component.css'
})
export class LegalComponent {
  readonly auth = inject(AuthService);
  private readonly route = inject(ActivatedRoute);

  readonly kind = (this.route.snapshot.data['kind'] as LegalKind) ?? 'privacy';
  readonly content = LEGAL_CONTENT[this.kind];
  readonly updatedAt = '2 janvier 2027';

  dashboardLink(): string | null {
    const role = this.auth.currentUser()?.role;
    if (role === 'ADMIN') return '/admin';
    if (role === 'AGENCY') return '/agence';
    if (role === 'CLIENT') return '/client';
    return null;
  }

  logout(): void {
    this.auth.logout();
  }
}
